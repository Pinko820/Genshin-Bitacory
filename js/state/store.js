/* Bitácora Genshin 5.0.0 — estado único de la aplicación.
 *
 * Un solo objeto inmutable con todo lo que la interfaz necesita para pintarse:
 *
 *   characters   Personaje[]          colección normalizada
 *   history      { [id]: Version[] }   historial de builds (máx. 20 por personaje)
 *   activeId     string | null         ficha abierta
 *   selectedIds  Set<string>           selección múltiple (exportar / comparar)
 *   filters      { query, element, rarity, level }
 *   viewMode     'list' | 'grid'
 *   syncStatus   string               texto de estado de la nube
 *
 * API mínima:
 *   getState()                 → estado actual (congelado; no mutar)
 *   setState(patch | fn)       → mezcla superficial y avisa a los suscriptores si algo cambió
 *   subscribe(fn, keys?)       → fn(state, prev, changedKeys); con `keys` solo se llama si cambia
 *                                alguna de esas claves. Devuelve la función para desuscribirse.
 *
 * Regla: nunca se muta un valor del estado; siempre se crea uno nuevo (nuevo array, nuevo Set…).
 * Así `Object.is(prev.x, next.x)` basta para saber qué cambió.
 */
import { filterCharacters, selectionState } from '../domain/filters.js';

export const EMPTY_FILTERS = Object.freeze({ query: '', element: '', rarity: '', level: '' });

export const initialState = () => ({
  characters: [],
  history: {},
  activeId: null,
  selectedIds: new Set(),
  filters: EMPTY_FILTERS,
  viewMode: 'list',
  syncStatus: 'Modo local'
});

export function createStore(initial = initialState()) {
  let state = Object.freeze({ ...initial });
  const subscribers = new Set();

  function getState() {
    return state;
  }

  function setState(patch) {
    const p = typeof patch === 'function' ? patch(state) : patch;
    if (!p) return;
    const changed = Object.keys(p).filter(k => !Object.is(state[k], p[k]));
    if (!changed.length) return;
    const prev = state;
    state = Object.freeze({ ...state, ...p });
    for (const sub of [...subscribers]) {
      if (!subscribers.has(sub)) continue;
      if (!sub.keys || sub.keys.some(k => changed.includes(k))) sub.fn(state, prev, changed);
    }
  }

  function subscribe(fn, keys) {
    const sub = { fn, keys: keys ? [].concat(keys) : null };
    subscribers.add(sub);
    return () => subscribers.delete(sub);
  }

  return { getState, setState, subscribe };
}

/** Instancia única de la aplicación. */
export const store = createStore();

/* ---------- Selectores (funciones puras sobre el estado) ---------- */

export const selectActive = s => s.characters.find(c => c.id === s.activeId) || null;
export const selectVisible = s => filterCharacters(s.characters, s.filters);
export const selectSelected = s => s.characters.filter(c => s.selectedIds.has(c.id));
export const selectVisibleSelection = s => selectionState(selectVisible(s), s.selectedIds);
