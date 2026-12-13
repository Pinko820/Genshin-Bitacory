/* Bitácora Genshin 5.0.0 — acciones: la única forma de cambiar el estado.
 *
 * Cada acción calcula el siguiente estado a partir del actual y llama a store.setState().
 * No tocan el DOM. Las acciones que representan una edición del usuario avisan además a
 * `onLocalChange` (la app conecta ahí la cola de la nube); las que vienen de la nube no,
 * para no reenviar a Firestore lo que acaba de llegar de Firestore.
 */
import { clone, normalizeWithImage } from '../domain/core.js';
import { store, selectVisible } from './store.js';

const HISTORY_LIMIT = 20;
const localChangeListeners = new Set();

/** Registra quién debe enterarse de las ediciones locales (p. ej. cloud.onLocalSave). */
export function onLocalChange(fn) {
  localChangeListeners.add(fn);
  return () => localChangeListeners.delete(fn);
}

function notifyLocalChange() {
  const { characters } = store.getState();
  localChangeListeners.forEach(fn => fn(characters));
}

function withVersion(history, id, data) {
  return { ...history, [id]: [{ fecha: new Date().toISOString(), data }, ...(history[id] || [])].slice(0, HISTORY_LIMIT) };
}

const firstId = chars => chars[0]?.id || null;
const keepExisting = (ids, chars) => new Set([...ids].filter(id => chars.some(c => c.id === id)));

/* ---------- Arranque ---------- */

/** Carga inicial: estado guardado + preferencias. Ajusta activo/selección a lo que existe. */
export function hydrate({ characters, history, activeId, selectedIds = [], viewMode = 'list' }) {
  store.setState({
    characters,
    history,
    activeId: characters.some(c => c.id === activeId) ? activeId : firstId(characters),
    selectedIds: keepExisting(selectedIds, characters),
    viewMode
  });
}

/** Primer guardado tras cargar (equivale al save() inicial de versiones anteriores). */
export const announceInitialLoad = notifyLocalChange;

/* ---------- Navegación, selección y filtros ---------- */

export function selectCharacter(id) {
  store.setState({ activeId: id });
}

export function toggleSelected(id, on) {
  store.setState(s => {
    const next = new Set(s.selectedIds);
    on ? next.add(id) : next.delete(id);
    return { selectedIds: next };
  });
}

/** «Seleccionar visibles»: marca o desmarca solo los personajes que pasan los filtros. */
export function setVisibleSelected(on) {
  store.setState(s => {
    const next = new Set(s.selectedIds);
    selectVisible(s).forEach(c => (on ? next.add(c.id) : next.delete(c.id)));
    return { selectedIds: next };
  });
}

export function setFilter(key, value) {
  store.setState(s => (s.filters[key] === value ? null : { filters: { ...s.filters, [key]: value } }));
}

/** Píldora de elemento: un segundo clic sobre el mismo elemento quita el filtro. */
export function toggleElementFilter(value) {
  const current = store.getState().filters.element;
  setFilter('element', current === value && value !== '' ? '' : value);
}

export function setViewMode(mode) {
  store.setState({ viewMode: mode === 'grid' ? 'grid' : 'list' });
}

export function setSyncStatus(text) {
  store.setState({ syncStatus: text });
}

/* ---------- Ediciones de la colección (locales → nube) ---------- */

/** Guarda una ficha ya validada. Si existía, la versión anterior pasa al historial. */
export function saveCharacter(valid) {
  store.setState(s => {
    const old = s.characters.find(x => x.id === valid.id);
    return {
      characters: old ? s.characters.map(x => (x.id === valid.id ? valid : x)) : [...s.characters, valid],
      history: old ? withVersion(s.history, valid.id, old) : s.history,
      activeId: valid.id
    };
  });
  notifyLocalChange();
}

export function deleteCharacter(id) {
  store.setState(s => {
    const characters = s.characters.filter(x => x.id !== id);
    const selectedIds = new Set(s.selectedIds);
    selectedIds.delete(id);
    return { characters, selectedIds, activeId: firstId(characters) };
  });
  notifyLocalChange();
}

/** Borra TODOS los personajes, historial y limpia selección/activo. */
export function deleteAllCharacters() {
  store.setState({
    characters: [],
    history: {},
    activeId: null,
    selectedIds: new Set()
  });
  notifyLocalChange();
}

/** Resultado de exporter.parseImport: reemplaza la colección y limpia la selección. */
export function importCollection({ characters, activeId }) {
  store.setState({ characters, activeId, selectedIds: new Set() });
  notifyLocalChange();
}

export function saveSnapshot(id = store.getState().activeId) {
  const c = store.getState().characters.find(x => x.id === id);
  if (!c) return;
  store.setState(s => ({ history: withVersion(s.history, id, clone(c)) }));
  notifyLocalChange();
}

/** Restaura la versión `index` del historial; la actual se guarda antes en el historial. */
export function restoreVersion(id, index) {
  const s = store.getState();
  const current = s.characters.find(x => x.id === id);
  const entry = s.history[id]?.[index];
  if (!current || !entry) return;
  const restored = normalizeWithImage(entry.data);
  store.setState({
    characters: s.characters.map(x => (x.id === id ? restored : x)),
    history: withVersion(s.history, id, clone(current))
  });
  notifyLocalChange();
}

/* ---------- Cambios que llegan de la nube (no se reenvían) ---------- */

export function applyRemoteCharacters(next) {
  store.setState(s => {
    const characters = next.map(normalizeWithImage);
    return {
      characters,
      activeId: characters.some(c => c.id === s.activeId) ? s.activeId : firstId(characters),
      selectedIds: keepExisting(s.selectedIds, characters)
    };
  });
}

