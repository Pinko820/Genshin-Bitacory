/* Bitácora Genshin 5.0.0 — historial de builds del personaje activo (snapshot y restaurar). */
import { esc as E } from '../domain/core.js';
import { selectActive } from '../state/store.js';
import * as actions from '../state/actions.js';
import { $, toast } from './dom.js';

let getState;

export function mount({ store }) {
  getState = store.getState;
  // Delegación: un solo listener para «Guardar snapshot» y todos los «Restaurar».
  $('#historyBody').addEventListener('click', e => {
    const id = getState().activeId;
    if (e.target.closest('#saveSnapshot')) {
      actions.saveSnapshot(id);
      $('#historyDialog').close();
      toast('Snapshot guardado');
      return;
    }
    const b = e.target.closest('[data-restore]');
    if (!b || !confirm('¿Restaurar esta versión? Se guardará la actual en el historial.')) return;
    actions.restoreVersion(id, Number(b.dataset.restore));
    $('#historyDialog').close();
  });
}

export function open() {
  const state = getState();
  const c = selectActive(state);
  if (!c) return;
  const entries = state.history[c.id] || [];
  $('#historyBody').innerHTML =
    `<p>Historial de ${E(c.nombre)}. Hasta 20 versiones anteriores.</p>` +
    `<button id="saveSnapshot" class="primary">Guardar snapshot actual</button>` +
    `<div class="history-list">${
      entries
        .map(
          (x, i) =>
            `<div class="history-row"><span>${E(new Date(x.fecha).toLocaleString('es-MX'))}</span><button class="ghost" data-restore="${i}">Restaurar</button></div>`
        )
        .join('') || '<p class="muted">Sin versiones anteriores.</p>'
    }</div>`;
  $('#historyDialog').showModal();
}
