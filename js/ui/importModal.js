/* Bitácora Genshin 5.0.0 — diálogo «Importar JSON». La validación y la fusión las hace
 * exporter.parseImport (puro); el resultado se aplica con actions.importCollection.
 */
import * as actions from '../state/actions.js';
import { parseImport, IMPORT_MAX_BYTES } from '../services/exporter.js';
import { $, toast } from './dom.js';

let getState;

export function open() {
  $('#importFeedback').textContent = '';
  $('#importDialog').showModal();
}

function confirmImport() {
  try {
    const { characters, incoming, activeId } = parseImport($('#importText').value, {
      mode: $('#importMode').value,
      current: getState().characters
    });
    actions.importCollection({ characters, activeId });
    $('#importFeedback').textContent = `✓ Importados ${incoming.length} personajes`;
    toast('Importación completada');
    $('#importDialog').close();
  } catch (err) {
    $('#importFeedback').textContent = '⚠ ' + err.message;
  }
}

export function mount({ store }) {
  getState = store.getState;
  const dialog = $('#importDialog');

  dialog.addEventListener('change', async e => {
    if (e.target.id !== 'importFile') return;
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > IMPORT_MAX_BYTES) {
      toast('Archivo demasiado grande (máx. 5 MB)');
      return;
    }
    $('#importText').value = await f.text();
  });

  dialog.addEventListener('click', e => {
    if (e.target.closest('#confirmImport')) confirmImport();
  });
}
