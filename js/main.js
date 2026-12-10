/* Bitácora Genshin 5.0.0 — orquestador (punto de entrada que carga index.html).
 *
 * Arranque en 5 pasos:
 *   1. Cargar datos guardados (services/storage) e hidratar el store.
 *   2. Montar los módulos de UI (cada uno engancha sus listeners delegados una sola vez).
 *   3. Suscribir cada vista a las claves del store que usa.
 *   4. Suscribir la persistencia (localStorage) y la cola de la nube.
 *   5. Arrancar el servicio de nube.
 *
 * Flujo de datos (unidireccional):
 *   evento DOM → módulo UI → actions.* → store.setState → suscriptores → render(state)
 *                                                    ↘ persistencia / cloud.onLocalSave
 */
import { RAZOR_SEED } from '../data/razor.js';
import { clone } from './domain/core.js';
import { store } from './state/store.js';
import * as actions from './state/actions.js';
import { cloud } from './services/cloud.js';
import {
  loadCollection, saveCollection, loadViewMode, saveViewMode, loadUiState, saveUiState, loadTheme, saveTheme
} from './services/storage.js';
import { $, toast } from './ui/dom.js';
import { APP_VERSION } from './version.js';
import * as sidebar from './ui/sidebar.js';
import * as characterView from './ui/characterView.js';
import * as editorModal from './ui/editorModal.js';
import * as compareModal from './ui/compareModal.js';
import * as exportModal from './ui/exportModal.js';
import * as importModal from './ui/importModal.js';
import * as historyModal from './ui/historyModal.js';
import * as cloudPanel from './ui/cloudPanel.js';

const THEMES = ['hoyolab', 'enkanomiya', 'fontaine', 'natlan'];

/* Versión única (package.json / js/version.js): se inyecta en el título y la cabecera. */
document.title = `Bitácora Genshin ${APP_VERSION}`;
const versionBadge = $('#appVersion');
if (versionBadge) versionBadge.textContent = `V${APP_VERSION}`;

/* ---------- 1. Datos ---------- */

const loaded = loadCollection(RAZOR_SEED);
loaded.warnings.forEach(toast);
actions.hydrate({ ...loaded, ...loadUiState(), viewMode: loadViewMode() });

/* ---------- 2. Módulos de UI ---------- */

sidebar.mount({ onExport: exportModal.open, onCompare: compareModal.open });
characterView.mount({ store, onEdit: editorModal.open, onHistory: historyModal.open });
editorModal.mount({ store, onOpenImageManager: cloudPanel.openImageManager });
compareModal.mount({ store });
exportModal.mount({ store });
importModal.mount({ store });
historyModal.mount({ store });
cloudPanel.mount({ store });

// Cabecera: nuevo personaje e importar (nube/conflictos/imágenes los atiende cloudPanel).
$('.topactions').addEventListener('click', e => {
  if (e.target.closest('#newBtn')) editorModal.open(null);
  else if (e.target.closest('#importBtn')) importModal.open();
});

// Cualquier botón [data-close="<id del diálogo>"] cierra ese diálogo.
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-close]');
  if (btn) $('#' + btn.dataset.close)?.close();
});

// Tema visual (preferencia de presentación; no forma parte del estado de datos).
const themeSelect = $('#theme');
themeSelect.value = loadTheme(THEMES, 'hoyolab');
document.body.dataset.theme = themeSelect.value;
themeSelect.addEventListener('change', e => {
  document.body.dataset.theme = e.target.value;
  saveTheme(e.target.value);
});

/* ---------- 3. Vistas suscritas al store ---------- */

const views = [sidebar, characterView, cloudPanel];
for (const view of views) {
  store.subscribe(view.render, view.KEYS);
  view.render(store.getState());
}

/* ---------- 4. Persistencia y nube ---------- */

function persistCollection({ characters, history }) {
  try {
    saveCollection(characters, history);
  } catch {
    toast('Error de almacenamiento local: exporta una copia de seguridad');
  }
}

store.subscribe(persistCollection, ['characters', 'history']);
store.subscribe(saveUiState, ['activeId', 'selectedIds']);
store.subscribe(({ viewMode }) => saveViewMode(viewMode), ['viewMode']);
// Solo las ediciones locales van a la cola de la nube (los cambios remotos no se reenvían).
actions.onLocalChange(chars => cloud.onLocalSave(chars));

// Si los datos guardados estaban corruptos no se sobrescriben en este arranque.
if (!loaded.loadFailed) {
  persistCollection(store.getState());
  actions.announceInitialLoad();
}

/* ---------- 5. Nube ---------- */

cloud.init({
  get: () => clone(store.getState().characters),
  apply: actions.applyRemoteCharacters
});
