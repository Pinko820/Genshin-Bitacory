/* Bitácora Genshin 5.0.0 — comparador de builds (exactamente 2 personajes seleccionados).
 * Las filas las calcula el dominio (analyzer.compareRows); aquí solo se pinta la tabla.
 */
import { esc as E } from '../domain/core.js';
import { compareRows } from '../domain/analyzer.js';
import { selectSelected } from '../state/store.js';
import { $ } from './dom.js';

let getState;

export function mount({ store }) {
  getState = store.getState;
}

export function open() {
  const [a, b] = selectSelected(getState());
  if (!a || !b) return;
  const rows = compareRows(a, b);
  $('#compareBody').innerHTML =
    `<div class="tablewrap"><table><thead><tr><th>Atributo</th><th>${E(a.nombre)}</th><th>${E(b.nombre)}</th></tr></thead>` +
    `<tbody>${rows.map(r => `<tr>${r.map(v => `<td>${E(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  $('#compareDialog').showModal();
}
