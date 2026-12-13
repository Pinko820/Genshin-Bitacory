/* Bitácora Genshin 5.0.0 — barra lateral: lista/cuadrícula, filtros, selección múltiple
 * y botones de exportar/comparar.
 *
 * Lee el estado del store y pinta; los eventos se escuchan UNA vez en el contenedor <aside>
 * (delegación) y se traducen en acciones. No guarda estado propio.
 */
import { esc as E } from '../domain/core.js';
import { selectVisible, selectVisibleSelection } from '../state/store.js';
import * as actions from '../state/actions.js';
import { $, $$, avatarMarkup, toast } from './dom.js';

/** Claves del store que obligan a repintar la barra lateral. */
export const KEYS = ['characters', 'activeId', 'selectedIds', 'filters', 'viewMode'];

let root;

export function mount({ onExport, onCompare }) {
  root = $('.sidebar');

  root.addEventListener('click', e => {
    const t = e.target;
    const open = t.closest('[data-open]');
    if (open) return actions.selectCharacter(open.dataset.open);
    const el = t.closest('.el-pill');
    if (el) return actions.toggleElementFilter(el.dataset.val);
    const rar = t.closest('.rar-pill');
    if (rar) return actions.setFilter('rarity', rar.dataset.val);
    const view = t.closest('.view-btn');
    if (view) return actions.setViewMode(view.dataset.view);
    if (t.closest('#exportBtn')) return onExport();
    if (t.closest('#compareBtn')) return onCompare();
    if (t.closest('#clearAllBtn')) {
      if (confirm('¿Borrar TODOS los personajes, historial y builds guardados?\nEsta acción no se puede deshacer.')) {
        actions.deleteAllCharacters();
        toast('Bitácora vaciada');
      }
      return;
    }
  });

  root.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-check]')) actions.toggleSelected(t.dataset.check, t.checked);
    else if (t.id === 'allCheck') actions.setVisibleSelected(t.checked);
    else if (t.id === 'levelFilter') actions.setFilter('level', t.value);
  });

  root.addEventListener('input', e => {
    if (e.target.id === 'search') actions.setFilter('query', e.target.value);
  });
}

export function render(state) {
  const { characters, activeId, selectedIds, filters, viewMode } = state;
  const visible = selectVisible(state);

  $('#count', root).textContent = characters.length;
  const list = $('#list', root);
  list.classList.toggle('grid-view', viewMode === 'grid');
  list.innerHTML =
    visible
      .map(
        x =>
          `<div class="char-row ${x.id === activeId ? 'active' : ''}">` +
          `<input type="checkbox" aria-label="Seleccionar ${E(x.nombre)}" data-check="${E(x.id)}" ${selectedIds.has(x.id) ? 'checked' : ''}>` +
          `<button class="char-choice" data-open="${E(x.id)}">${avatarMarkup(x)}<span><b>${E(x.nombre)}</b><small>Nv. ${E(x.nivel)} · ${E(x.elemento)} · <i>${'★'.repeat(x.rareza)}</i></small></span></button>` +
          `</div>`
      )
      .join('') || '<p class="muted pad">No hay resultados.</p>';

  $('#selectionInfo', root).textContent = `${selectedIds.size} seleccionados`;
  const sel = selectVisibleSelection(state);
  const all = $('#allCheck', root);
  all.checked = sel.checked;
  all.indeterminate = sel.indeterminate;
  $('#exportBtn', root).disabled = !selectedIds.size;
  $('#compareBtn', root).disabled = selectedIds.size !== 2;

  // Los controles reflejan el store (fuente de verdad), no al revés.
  const search = $('#search', root);
  if (search.value !== filters.query) search.value = filters.query;
  $('#levelFilter', root).value = filters.level;
  $$('.el-pill', root).forEach(b => b.classList.toggle('active', b.dataset.val === filters.element));
  $$('.rar-pill', root).forEach(b => b.classList.toggle('active', b.dataset.val === filters.rarity));
  $$('.view-btn', root).forEach(b => b.classList.toggle('active', b.dataset.view === viewMode));
}
