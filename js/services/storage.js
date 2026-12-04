/* Bitácora Genshin 5.0.0 — persistencia local (localStorage).
 *
 * Sin DOM. Devuelve datos y una lista de avisos; la UI decide cómo mostrarlos (toast).
 * Claves conservadas desde la v2 para que las colecciones existentes se lean igual.
 */
import { normalize, normalizeWithImage } from '../domain/core.js';

export const KEYS = {
  characters: 'genshin-bitacora-v2',
  legacy: 'genshin-bitacora-v1',
  history: 'genshin-bitacora-history-v2',
  viewMode: 'bitacora_list_view',
  ui: 'bitacora_ui_state_v1'
};

/**
 * Lee la colección (clave v2, o legado v1, o semilla si no hay nada).
 * Devuelve { characters, history, loadFailed, warnings[] }.
 *  - Si el JSON está corrupto se guarda una copia en `genshin-corrupt-<ts>` y loadFailed = true
 *    (la app no sobrescribe la clave original en ese arranque).
 *  - Las fichas que no pasan `normalize` se apartan en `genshin-invalid-<ts>`.
 */
export function loadCollection(seed) {
  const warnings = [];
  let characters = [],
    history = {},
    loadFailed = false;
  try {
    const raw = localStorage.getItem(KEYS.characters),
      old = localStorage.getItem(KEYS.legacy);
    const sourceKey = raw !== null ? KEYS.characters : old !== null ? KEYS.legacy : null;
    const sourceText = raw !== null ? raw : old;
    let source;
    try {
      source = sourceKey ? JSON.parse(sourceText) : [seed].filter(Boolean);
    } catch {
      loadFailed = true;
      const backupKey = 'genshin-corrupt-' + Date.now();
      try {
        localStorage.setItem(backupKey, sourceText);
      } catch (storageError) {
        console.warn('No se pudo conservar la copia corrupta', storageError);
      }
      warnings.push('Los datos no se pudieron leer; se conservó una copia en ' + backupKey);
      source = [];
    }
    if (!Array.isArray(source)) source = [];
    const invalid = [];
    characters = source
      .map(x => {
        try {
          return normalizeWithImage(x);
        } catch {
          invalid.push(x);
          return null;
        }
      })
      .filter(Boolean);
    if (invalid.length) {
      const invalidKey = 'genshin-invalid-' + Date.now();
      try {
        localStorage.setItem(invalidKey, JSON.stringify(invalid));
      } catch (error) {
        console.warn('No se pudieron conservar fichas inválidas', error);
      }
      warnings.push('Se conservaron ' + invalid.length + ' fichas inválidas en ' + invalidKey);
    }
    try {
      history = JSON.parse(localStorage.getItem(KEYS.history) || '{}') || {};
    } catch (error) {
      history = {};
      console.warn('Historial inválido', error);
    }
    if (!characters.length && !loadFailed && !sourceKey && seed) characters = [normalize(seed)];
  } catch (error) {
    console.warn(error);
    characters = seed ? [normalize(seed)] : [];
  }
  return { characters, history, loadFailed, warnings };
}

/** Guarda personajes e historial. Lanza si la cuota está llena. */
export function saveCollection(characters, history) {
  localStorage.setItem(KEYS.characters, JSON.stringify(characters));
  if (history) localStorage.setItem(KEYS.history, JSON.stringify(history));
}

/* ---------- Preferencias de interfaz ---------- */

export function loadViewMode() {
  try {
    return localStorage.getItem(KEYS.viewMode) === 'grid' ? 'grid' : 'list';
  } catch {
    return 'list';
  }
}

export function saveViewMode(mode) {
  try {
    localStorage.setItem(KEYS.viewMode, mode);
  } catch {}
}

/** Personaje activo y selección múltiple de la última sesión ({} si no hay). */
export function loadUiState() {
  try {
    const ui = JSON.parse(localStorage.getItem(KEYS.ui) || '{}') || {};
    return {
      activeId: typeof ui.activeId === 'string' ? ui.activeId : null,
      selectedIds: Array.isArray(ui.selectedIds) ? ui.selectedIds.filter(id => typeof id === 'string') : []
    };
  } catch {
    return { activeId: null, selectedIds: [] };
  }
}

export function saveUiState({ activeId, selectedIds }) {
  try {
    localStorage.setItem(KEYS.ui, JSON.stringify({ activeId, selectedIds: [...selectedIds] }));
  } catch {}
}

export function loadTheme(allowed, fallback) {
  try {
    const t = localStorage.getItem('genshin-theme') || fallback;
    return allowed.includes(t) ? t : fallback;
  } catch {
    return fallback;
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem('genshin-theme', theme);
  } catch {}
}
