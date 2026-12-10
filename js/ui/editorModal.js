/* Bitácora Genshin 5.0.0 — modal de edición: formulario por pestañas, píldoras, filas
 * dinámicas (bonos, aquelarre), artefactos en acordeón, imagen híbrida y vista previa en vivo.
 *
 * `editorDraft` es estado EFÍMERO del formulario (no va al store): solo existe mientras el
 * modal está abierto. Al guardar se valida con `normalize` y se envía con actions.saveCharacter.
 * Todos los eventos se atienden con delegación en <form id="characterForm">, así que el
 * contenido de las pestañas puede repintarse sin volver a enganchar listeners.
 */
import {
  slots, elements, subtypes, mainTypes, esc as E, n as N, fmt as F, clone, defaults, normalize,
  computeSets, collectSetNames
} from '../domain/core.js';
import { derived, safeCv, mainStatText } from '../domain/analyzer.js';
import * as actions from '../state/actions.js';
import { cloud } from '../services/cloud.js';
import { removeCachedImage, resolveCharacterImage, fileToDataUrl, MAX_IMAGE_BYTES } from '../services/images.js';
import { $, $$, toast, icon, avatarMarkup, setBonusesMarkup, cacheImageOrWarn } from './dom.js';

/* Rangos oficiales de ascensión (nivel actual / nivel máximo desbloqueado). */
const ASCENSION_LEVELS = [
  '1/20', '20/20', '20/40', '40/40', '40/50', '50/50', '50/60',
  '60/60', '60/70', '70/70', '70/80', '80/80', '80/90', '90/90'
];
const QUICK_ARTIFACT_LEVELS = [0, 4, 8, 12, 16, 20];
const CONSTELLATIONS = [0, 1, 2, 3, 4, 5, 6];
const FRIENDSHIP = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TALENT_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const BONUS_TYPES = ['Daño Físico', ...elements.map(el => 'Daño ' + el), 'Bono de Curación'];

let editorDraft = null,
  previewRaf = null,
  getState = () => ({ characters: [] });

/** Nombres para el <datalist> de conjuntos (lógica pura en domain/core.js). */
const setNames = () => collectSetNames(getState().characters, editorDraft);


/** Comparación tolerante: numérica si ambos lados son números, textual en otro caso. */
function same(a, b) {
  const x = String(a ?? '').trim(),
    y = String(b ?? '').trim();
  return x !== '' && y !== '' && !isNaN(x) && !isNaN(y) ? Number(x) === Number(y) : x === y;
}

/** Valor tipado de un control del formulario (los ocultos con data-num se tratan como números). */
function readValue(el) {
  return el.type === 'number' || el.dataset.num ? N(el.value) : el.value.trim();
}

/**
 * Campo de formulario. `options` admite cadenas/números o {value,label}; si el valor actual no está
 * entre las opciones se conserva como primera opción para no perder datos. `attrs` añade atributos al input.
 */
function field(label, path, value = '', type = 'text', options, attrs = '') {
  const v = E(value ?? '');
  let control;
  if (options) {
    const opts = options.map(o =>
      o && typeof o === 'object'
        ? { value: String(o.value), label: String(o.label ?? o.value) }
        : { value: String(o), label: String(o) }
    );
    const known = value === '' || value == null || opts.some(o => o.value === String(value));
    const list = known ? opts : [{ value: String(value), label: String(value) }, ...opts];
    control = `<select data-path="${path}">${list
      .map(
        o =>
          `<option value="${E(o.value)}" ${o.value === String(value) ? 'selected' : ''}>${E(o.label)}</option>`
      )
      .join('')}</select>`;
  } else if (type === 'textarea') {
    control = `<textarea rows="3" data-path="${path}">${v}</textarea>`;
  } else {
    control = `<input type="${type}" ${type === 'number' ? 'step="any"' : ''} data-path="${path}" value="${v}" ${attrs}>`;
  }
  return `<label class="field"><span>${E(label)}</span>${control}</label>`;
}

function group(title, html, cls = 'fields') {
  return `<fieldset><legend>${title}</legend><div class="${cls}">${html}</div></fieldset>`;
}

/* ----- Botones segmentados (píldoras) ----- */

function pillButtons(path, values, current, fmt = v => String(v)) {
  return values
    .map(v => {
      const on = same(v, current);
      return `<button type="button" class="pill-btn${on ? ' active' : ''}" data-set-path="${path}" data-set-value="${E(v)}" aria-pressed="${on}">${E(fmt(v))}</button>`;
    })
    .join('');
}

/**
 * Campo de píldoras sincronizado con el borrador: un <input type="hidden" data-path> guarda el
 * valor (así syncDraftFromForm y el guardado lo leen igual que cualquier otro campo).
 * Si el valor guardado queda fuera del rango, se añade como píldora extra para no perderlo.
 */
function pillField(label, path, values, current, fmt) {
  const cur = current ?? '';
  const num = Number(cur);
  const list =
    cur !== '' && !isNaN(num) && !values.some(v => same(v, cur))
      ? [...values, num].sort((a, b) => a - b)
      : values;
  return (
    `<div class="field field-wide" role="group" aria-label="${E(label)}"><span>${E(label)}</span>` +
    `<input type="hidden" data-path="${path}" data-num="1" value="${E(cur)}">` +
    `<div class="pill-group">${pillButtons(path, list, cur, fmt)}</div></div>`
  );
}

function syncPills(path, value) {
  $$('#formFields .pill-btn').forEach(btn => {
    if (btn.dataset.setPath !== path) return;
    const on = same(btn.dataset.setValue, value);
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

function findByPath(path) {
  return $('#formFields').querySelector(`[data-path="${path}"]`);
}

/* ----- Filas dinámicas (talentos de aquelarre y bonos) ----- */

function witchFields(t, i) {
  const tipo = t.tipo || (/rito|taumaturg|bruja|aquelarre/i.test(t.nombre || '') ? 'aquelarre' : 'talento');
  return (
    `<div class="witch-edit"><div class="fields">` +
    `${field('Tipo', `aquelarres.${i}.tipo`, tipo, 'text', [
      { value: 'talento', label: 'Talento especial' },
      { value: 'aquelarre', label: 'Aquelarre' }
    ])}` +
    `${field('Nombre', `aquelarres.${i}.nombre`, t.nombre)}` +
    `${field('Nivel', `aquelarres.${i}.nivel`, t.nivel, 'number')}` +
    `${field('Descripción', `aquelarres.${i}.descripcion`, t.descripcion, 'textarea')}` +
    `</div><button type="button" class="danger remove-witch">Quitar talento</button></div>`
  );
}

function bonusRow(b, i) {
  const cur = b?.tipo ?? '';
  const opts = ['', ...BONUS_TYPES];
  if (cur !== '' && !BONUS_TYPES.includes(cur)) opts.splice(1, 0, cur);
  return (
    `<div class="bonus-row">` +
    `<select data-path="atributos.bonos.${i}.tipo" aria-label="Tipo de bono">${opts
      .map(
        o =>
          `<option value="${E(o)}" ${o === cur ? 'selected' : ''}>${o === '' ? '— Tipo de bono —' : E(o)}</option>`
      )
      .join('')}</select>` +
    `<input type="number" step="any" data-path="atributos.bonos.${i}.valor" value="${E(b?.valor ?? '')}" placeholder="Valor %" aria-label="Valor del bono (%)">` +
    `<button type="button" class="danger remove-bonus" aria-label="Quitar bono">✕</button>` +
    `</div>`
  );
}

/** Renumera los data-path de una lista dinámica tras añadir o quitar filas. */
function reindexRows(container, rowSelector, prefix) {
  if (!container) return;
  const re = new RegExp('^' + prefix.replace(/\./g, '\\.') + '\\.\\d+\\.');
  container.querySelectorAll(rowSelector).forEach((row, i) => {
    row.querySelectorAll('[data-path]').forEach(el => {
      el.dataset.path = el.dataset.path.replace(re, `${prefix}.${i}.`);
    });
  });
}

function setPath(obj, path, v) {
  const parts = path.split('.');
  let x = obj;
  parts.slice(0, -1).forEach((p, i) => {
    if (x[p] == null) x[p] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    x = x[p];
  });
  x[parts.at(-1)] = v;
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

/**
 * Vuelca todos los controles [data-path] del formulario sobre `obj`. Las listas dinámicas
 * (aquelarres, bonos) se vacían antes para que las filas eliminadas desaparezcan.
 * Lo usan tanto la vista previa en vivo como el guardado (antes era código duplicado).
 */
function readFormInto(obj) {
  obj.aquelarres = [];
  if (obj.atributos) obj.atributos.bonos = [];
  $$('[data-path]', $('#formFields')).forEach(el => setPath(obj, el.dataset.path, readValue(el)));
  obj.artefactos.forEach((a, i) => {
    a.ranura = slots[i];
  });
  return obj;
}

function syncDraftFromForm() {
  if (!editorDraft) return;
  readFormInto(editorDraft);
  editorDraft.conjuntosActivos = computeSets(editorDraft.artefactos);
}

/** Actualiza en vivo el <summary> de cada acordeón (nivel, estadística principal y CV). */
function updateArtifactSummaries() {
  (editorDraft?.artefactos || []).forEach((t, i) => {
    const put = (kind, text) => {
      const el = $(`[data-acc-${kind}="${i}"]`);
      if (el) el.textContent = text;
    };
    put('level', `+${N(t?.nivel)}`);
    put('main', mainStatText(t));
    put('cv', `CV ${F(safeCv(t))}`);
  });
}

function renderEditorLiveUI() {
  if (!editorDraft) return;
  const d = derived(editorDraft),
    a = editorDraft.atributos || {},
    w = editorDraft.arma || {},
    nombre = editorDraft.nombre || 'Nuevo personaje',
    setsHtml = setBonusesMarkup(editorDraft),
    setsCompactHtml = setBonusesMarkup(editorDraft, { compact: true });

  const bonusBox = $('#editorSetBonuses');
  if (bonusBox) bonusBox.innerHTML = setsHtml;

  updateArtifactSummaries();

  const thumbBox = $('#editorImgThumb');
  if (thumbBox) {
    const imgSrc = resolveCharacterImage(editorDraft);
    thumbBox.innerHTML = imgSrc
      ? `<img src="${E(imgSrc)}" alt="${E(nombre)}">`
      : icon(editorDraft.elemento);
  }

  const previewPane = $('#editorLivePreview');
  if (previewPane) {
    previewPane.innerHTML =
      `<div class="live-card">` +
      `<div class="live-card-head">${avatarMarkup(editorDraft)}<div><span class="eyebrow">${E(editorDraft.elemento)} · ${editorDraft.rareza}★</span><h3>${E(nombre)}</h3><small>Nv. ${E(editorDraft.nivel)} · C${N(editorDraft.constelacion)} · Amistad ${N(editorDraft.amistad)}</small></div></div>` +
      `<div class="live-stats-mini">` +
      `<div class="live-stat-pill"><span>Vida</span><strong>${F(d.vida)}</strong></div>` +
      `<div class="live-stat-pill"><span>ATQ</span><strong>${F(d.ataque)}</strong></div>` +
      `<div class="live-stat-pill"><span>DEF</span><strong>${F(d.defensa)}</strong></div>` +
      `<div class="live-stat-pill"><span>Maestría</span><strong>${F(a.maestria)}</strong></div>` +
      `<div class="live-stat-pill"><span>Prob / Daño</span><strong>${F(a.probCrit)}% / ${F(a.danoCrit)}%</strong></div>` +
      `<div class="live-stat-pill"><span>CV Substats</span><strong>${F(d.cv)}</strong></div>` +
      `</div>` +
      `<div class="live-stat-pill"><span>Arma / Talentos</span><strong>${E(w.nombre || 'Sin arma')} · ${N(editorDraft.talentos?.normal)}/${N(editorDraft.talentos?.elemental)}/${N(editorDraft.talentos?.definitiva)}</strong></div>` +
      `${setsCompactHtml ? `<div><span class="eyebrow">BONOS DE CONJUNTO ACTIVOS</span><div class="set-bonuses-summary" style="margin-top:6px;margin-bottom:0">${setsCompactHtml}</div></div>` : ''}` +
      `</div>`;
  }
}

function scheduleEditorLiveUpdate() {
  if (previewRaf) return;
  previewRaf = requestAnimationFrame(() => {
    previewRaf = null;
    syncDraftFromForm();
    renderEditorLiveUI();
  });
}

/** Mantiene sincronizadas las píldoras con su campo y programa la vista previa. */
function onFormInput(e) {
  const t = e.target;
  if (t?.dataset?.path) syncPills(t.dataset.path, t.value);
  scheduleEditorLiveUpdate();
}

function artifactSlotMarkup(slot, i, t) {
  const slotMainTypes = mainTypes.filter(type =>
    slot === 'Flor'
      ? type === 'Vida'
      : slot === 'Pluma'
      ? type === 'ATQ'
      : slot === 'Reloj'
      ? ['Vida %', 'DEF %', 'ATQ %', 'Maestría Elemental', 'Recarga de Energía %'].includes(type)
      : slot === 'Tiara'
      ? [
          'Vida %',
          'DEF %',
          'ATQ %',
          'Maestría Elemental',
          'Prob. CRIT %',
          'Daño CRIT %',
          'Bono de Curación %'
        ].includes(type)
      : true
  );
  const levelPath = `artefactos.${i}.nivel`;
  return (
    `<details class="artifact-accordion"${i === 0 ? ' open' : ''}>` +
    `<summary>` +
    `<span class="acc-slot">${E(slot)}</span>` +
    `<span class="acc-level" data-acc-level="${i}">+${N(t.nivel)}</span>` +
    `<span class="acc-main" data-acc-main="${i}">${E(mainStatText(t))}</span>` +
    `<span class="acc-cv" data-acc-cv="${i}">CV ${F(safeCv(t))}</span>` +
    `</summary>` +
    `<div class="artifact-accordion-body"><div class="fields">` +
    `${field('Nombre', `artefactos.${i}.nombre`, t.nombre)}` +
    `<div class="field"><span>Nivel</span><div class="level-control">` +
    `<input type="number" step="any" data-path="${levelPath}" value="${E(t.nivel ?? '')}" aria-label="Nivel de ${E(slot)}">` +
    `<div class="pill-group" role="group" aria-label="Nivel rápido de ${E(slot)}">${pillButtons(levelPath, QUICK_ARTIFACT_LEVELS, t.nivel)}</div>` +
    `</div></div>` +
    `${field('Conjunto', `artefactos.${i}.conjunto`, t.conjunto, 'text', undefined, 'list="setsDatalist" autocomplete="off" placeholder="Escribe o elige un conjunto"')}` +
    `${field('Principal · tipo', `artefactos.${i}.principal.tipo`, t.principal.tipo, 'text', slotMainTypes)}` +
    `${field('Principal · valor', `artefactos.${i}.principal.valor`, t.principal.valor, 'number')}` +
    `${Array.from(
      { length: 4 },
      (_, j) =>
        field(`Sub ${j + 1} · tipo`, `artefactos.${i}.secundarias.${j}.tipo`, t.secundarias[j]?.tipo, 'text', [
          '',
          ...subtypes
        ]) +
        field(
          `Sub ${j + 1} · valor`,
          `artefactos.${i}.secundarias.${j}.valor`,
          t.secundarias[j]?.valor,
          'number'
        )
    ).join('')}` +
    `</div></div></details>`
  );
}

/** Abre el editor con una copia del personaje (o uno nuevo si `c` es null). */
export function open(c) {
  const d = c ? clone(c) : defaults();
  editorDraft = d;
  $('#characterForm').dataset.id = d.id;
  $('#editorTitle').textContent = c ? 'Editar ' + c.nombre : 'Nuevo personaje';

  // Pestaña 1: General y Atributos
  const statLabels = { vida: 'Vida', ataque: 'ATQ', defensa: 'DEF' };
  $('[data-tab-panel="general"]').innerHTML =
    group(
      'Datos generales',
      field('Nombre *', 'nombre', d.nombre) +
        field('Nivel', 'nivel', d.nivel, 'text', ASCENSION_LEVELS) +
        field('Elemento', 'elemento', d.elemento, 'text', elements) +
        field('Rareza', 'rareza', d.rareza, 'number', [4, 5]) +
        field('Perfil de evaluación', 'perfil', d.perfil || 'personalizado', 'text', [
          { value: 'personalizado', label: 'Personalizado' },
          { value: 'fisico', label: 'Físico' },
          { value: 'elemental', label: 'Elemental' },
          { value: 'soporte', label: 'Soporte' }
        ]) +
        pillField('Constelación', 'constelacion', CONSTELLATIONS, d.constelacion, v => 'C' + v) +
        pillField('Amistad', 'amistad', FRIENDSHIP, d.amistad)
    ) +
    group(
      'Atributos',
      ['base', 'extra']
        .map(part =>
          ['vida', 'ataque', 'defensa']
            .map(k =>
              field(`${statLabels[k]} ${part}`, `atributos.${k}.${part}`, d.atributos[k]?.[part], 'number')
            )
            .join('')
        )
        .join('') +
        [
          ['Maestría', 'maestria'],
          ['Prob. CRIT %', 'probCrit'],
          ['Daño CRIT %', 'danoCrit'],
          ['Recarga %', 'recarga']
        ]
          .map(([t, k]) => field(t, 'atributos.' + k, d.atributos[k], 'number'))
          .join(''),
      'fields fields-compact'
    ) +
    `<fieldset><legend>Bonos de daño y curación <button type="button" id="addBonus" class="ghost">＋ Añadir bono</button></legend><div id="bonusFields" class="bonus-list">${(d.atributos.bonos || []).map((b, i) => bonusRow(b, i)).join('')}</div></fieldset>`;

  // Pestaña 2: Arma y Talentos
  $('[data-tab-panel="weapon"]').innerHTML =
    group(
      'Arma',
      field('Nombre', 'arma.nombre', d.arma.nombre) +
        field('Nivel', 'arma.nivel', d.arma.nivel, 'text', ASCENSION_LEVELS) +
        field('Refinamiento', 'arma.refinamiento', d.arma.refinamiento, 'number', [1, 2, 3, 4, 5]) +
        field('ATQ base', 'arma.ataqueBase', d.arma.ataqueBase, 'number') +
        field('Subestadística · tipo', 'arma.subestadistica.tipo', d.arma.subestadistica?.tipo, 'text', [
          '',
          ...subtypes
        ]) +
        field(
          'Subestadística · valor',
          'arma.subestadistica.valor',
          d.arma.subestadistica?.valor,
          'number'
        )
    ) +
    group(
      'Talentos',
      pillField('Ataque normal', 'talentos.normal', TALENT_LEVELS, d.talentos.normal) +
        pillField('Habilidad elemental', 'talentos.elemental', TALENT_LEVELS, d.talentos.elemental) +
        pillField('Definitiva', 'talentos.definitiva', TALENT_LEVELS, d.talentos.definitiva)
    ) +
    `<fieldset><legend>Aquelarre / talentos especiales <button type="button" id="addWitch" class="ghost">＋ Añadir</button></legend><div id="witchFields">${d.aquelarres.map((t, i) => witchFields(t, i)).join('')}</div></fieldset>`;

  // Pestaña 3: Artefactos (mantiene #editorSetBonuses arriba y renderiza los 5 slots en acordeón)
  $('#editorArtifactsList').innerHTML =
    `<datalist id="setsDatalist">${setNames()
      .map(n => `<option value="${E(n)}"></option>`)
      .join('')}</datalist>` +
    `<fieldset><legend>Artefactos equipados</legend>${slots
      .map((slot, i) => artifactSlotMarkup(slot, i, d.artefactos[i]))
      .join('')}</fieldset>`;

  // Pestaña 4: Personalización e Imágenes Híbridas
  const currentImg = resolveCharacterImage(d);
  $('#editorImageControls').innerHTML = `
    <span class="eyebrow">IMAGEN DEL PERSONAJE (SISTEMA HÍBRIDO)</span>
    <div class="hybrid-image-row">
      <div id="editorImgThumb" class="hybrid-thumb-preview">
        ${currentImg ? `<img src="${E(currentImg)}" alt="Vista previa">` : icon(d.elemento)}
      </div>
      <div class="hybrid-image-actions">
        <label class="ghost" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px">
          ⇧ Subir imagen
          <input type="file" id="editorCustomImgFile" accept="image/png,image/jpeg,image/webp" hidden>
        </label>
        <button type="button" id="editorOpenGalleryBtn" class="ghost">▦ Gestor híbrido</button>
        <button type="button" id="editorClearImgBtn" class="ghost">↺ Usar icono elemental</button>
      </div>
    </div>
    <p id="editorImgStatus" class="hint" style="margin:6px 0 0">Catálogo automático, caché local o subida personalizada a Storage.</p>
  `;

  $('#editorCustomFields').innerHTML = group(
    'Ajustes de ficha',
    field('URL o ruta de imagen personalizada', 'imagen', currentImg)
  );

  switchEditorTab('general');
  renderEditorLiveUI();
  $('#editor').showModal();
}

/* ---------- Imagen del personaje (pestaña Personalización) ---------- */

const draftName = () => $('[data-path="nombre"]')?.value.trim() || editorDraft?.nombre || '';
const setImageStatus = text => {
  const el = $('#editorImgStatus');
  if (el) el.textContent = text;
};

async function onImageFile(file) {
  if (!file) return;
  if (file.size > MAX_IMAGE_BYTES) {
    toast('La imagen supera el máximo de 3 MB');
    return;
  }
  const charName = draftName();
  setImageStatus('Procesando imagen en caché local...');
  let dataUrl;
  try {
    dataUrl = await fileToDataUrl(file);
  } catch (err) {
    setImageStatus(err.message);
    return;
  }
  const urlInput = $('[data-path="imagen"]');
  if (urlInput) urlInput.value = dataUrl;
  if (editorDraft) editorDraft.imagen = dataUrl;
  if (charName) cacheImageOrWarn(charName, dataUrl);
  renderEditorLiveUI();

  if (!charName) {
    setImageStatus('✓ Imagen aplicada desde caché local');
    return;
  }
  // Gestor híbrido: copia local con nombre exacto y subida a Storage si hay sesión.
  try {
    setImageStatus('Sincronizando con el gestor híbrido...');
    const { uploaded } = await cloud.saveImage(charName, file);
    setImageStatus(uploaded ? '✓ Imagen guardada en caché y Storage' : '✓ Guardada localmente. Se subirá al conectar.');
  } catch (err) {
    setImageStatus('✓ Guardada localmente (' + err.message + ')');
  }
}

function clearImage() {
  const charName = draftName();
  const urlInput = $('[data-path="imagen"]');
  if (urlInput) urlInput.value = '';
  if (editorDraft) delete editorDraft.imagen;
  if (charName) removeCachedImage(charName);
  setImageStatus('Icono elemental restaurado.');
  renderEditorLiveUI();
}

/* ---------- Guardar ---------- */

function submit(form) {
  const id = form.dataset.id,
    old = getState().characters.find(x => x.id === id),
    d = readFormInto(old ? clone(old) : defaults());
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
    editorDraft = null;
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
    if (e.target.id === 'editorCustomImgFile') return onImageFile(e.target.files?.[0]);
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
    if (t.closest('#editorClearImgBtn')) return clearImage();
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    submit(form);
  });

  // Cerrar el diálogo (✕, Cancelar o Esc) descarta el borrador.
  $('#editor').addEventListener('close', () => {
    editorDraft = null;
  });
}
