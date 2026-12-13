/* Coordinador del modal de edición: ciclo de vida, validación, guardado y listeners. */
import { clone, defaults, normalize, collectSetNames } from '../domain/core.js';
import * as actions from '../state/actions.js';
import {
  renderEditorMarkup, syncPills, reindexRows, witchFields, bonusRow
} from './editor/formMarkup.js';
import { createDraftController } from './editor/draft.js';
import { createLivePreviewController } from './editor/livePreview.js';
import { createImageController } from './editor/images.js';
import { $, $$, toast, cacheImageOrWarn } from './dom.js';

const draftController = createDraftController();
const livePreview = createLivePreviewController({
  getDraft: draftController.get,
  syncDraft: () => draftController.sync($('#formFields'))
});
const imageController = createImageController({
  getDraft: draftController.get,
  setDraftImage: draftController.setImage,
  clearDraftImage: draftController.clearImage,
  renderPreview: livePreview.render
});

let getState = () => ({ characters: [] });

const setNames = () => collectSetNames(getState().characters, draftController.get());
const draftName = () => $('[data-path="nombre"]')?.value.trim() || draftController.get()?.nombre || '';

function findByPath(path) {
  return $('#formFields').querySelector(`[data-path="${path}"]`);
}

function switchEditorTab(tabKey) {
  $$('#editorTabs .tab-btn').forEach(btn => {
    const isTarget = btn.dataset.tab === tabKey;
    btn.classList.toggle('active', isTarget);
    btn.setAttribute('aria-selected', String(isTarget));
  });
  $$('#formFields .tab-panel').forEach(panel => {
    const isTarget = panel.dataset.tabPanel === tabKey;
    panel.classList.toggle('active', isTarget);
    panel.hidden = !isTarget;
  });
}

function scheduleEditorLiveUpdate() {
  livePreview.schedule();
}

function onFormInput(e) {
  const t = e.target;
  if (t?.dataset?.path) syncPills(t.dataset.path, t.value);
  scheduleEditorLiveUpdate();
}

/** Abre el editor con una copia del personaje (o uno nuevo si `c` es null). */
export function open(c) {
  const d = c ? clone(c) : defaults();
  draftController.set(d);
  $('#characterForm').dataset.id = d.id;
  $('#editorTitle').textContent = c ? 'Editar ' + c.nombre : 'Nuevo personaje';

  renderEditorMarkup(d, setNames());
  switchEditorTab('general');
  livePreview.render();
  $('#editor').showModal();
}

/* ---------- Guardar ---------- */

function submit(form) {
  const id = form.dataset.id,
    old = getState().characters.find(x => x.id === id),
    d = draftController.readInto(old ? clone(old) : defaults(), $('#formFields'));
  d.id = id;
  d.aquelarres = (d.aquelarres || []).filter(t => t?.nombre);
  d.atributos.bonos = (d.atributos.bonos || []).filter(b => b?.tipo);
  d.artefactos.forEach(a => {
    a.secundarias = (a.secundarias || []).filter(s => s?.tipo).slice(0, 4);
  });

  try {
    const valid = normalize(d);
    if (d.imagen) {
      valid.imagen = d.imagen;
      if (valid.nombre) cacheImageOrWarn(valid.nombre, d.imagen);
    } else {
      delete valid.imagen;
    }
    draftController.clear();
    livePreview.cancel();
    actions.saveCharacter(valid);
    $('#editor').close();
    toast('Personaje guardado');
  } catch (err) {
    toast(err.message);
  }
}

/* ---------- Eventos (delegación en el <form>) ---------- */

export function mount({ store, onOpenImageManager }) {
  getState = store.getState;
  const form = $('#characterForm');

  form.addEventListener('input', onFormInput);
  form.addEventListener('change', e => {
    if (e.target.id === 'editorCustomImgFile') return imageController.load(e.target.files?.[0]);
    onFormInput(e);
  });

  form.addEventListener('click', e => {
    const t = e.target;
    const tab = t.closest('.tab-btn');
    if (tab) return switchEditorTab(tab.dataset.tab);

    const pill = t.closest('.pill-btn');
    if (pill) {
      const target = findByPath(pill.dataset.setPath);
      if (target) {
        target.value = pill.dataset.setValue;
        target.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return;
    }
    if (t.closest('#addWitch')) {
      const box = $('#witchFields');
      box.insertAdjacentHTML('beforeend', witchFields({ tipo: 'talento', nombre: '', nivel: 1, descripcion: '' }, box.children.length));
      return scheduleEditorLiveUpdate();
    }
    if (t.closest('#addBonus')) {
      const box = $('#bonusFields');
      box.insertAdjacentHTML('beforeend', bonusRow({ tipo: '', valor: '' }, box.children.length));
      box.lastElementChild?.querySelector('select')?.focus();
      return scheduleEditorLiveUpdate();
    }
    const removeWitch = t.closest('.remove-witch');
    if (removeWitch) {
      removeWitch.closest('.witch-edit').remove();
      reindexRows($('#witchFields'), '.witch-edit', 'aquelarres');
      return scheduleEditorLiveUpdate();
    }
    const removeBonus = t.closest('.remove-bonus');
    if (removeBonus) {
      removeBonus.closest('.bonus-row').remove();
      reindexRows($('#bonusFields'), '.bonus-row', 'atributos.bonos');
      return scheduleEditorLiveUpdate();
    }
    if (t.closest('#editorOpenGalleryBtn')) return onOpenImageManager(draftName());
    if (t.closest('#editorClearImgBtn')) return imageController.clear();
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    submit(form);
  });

  $('#editor').addEventListener('close', () => {
    draftController.clear();
    livePreview.cancel();
  });
}
