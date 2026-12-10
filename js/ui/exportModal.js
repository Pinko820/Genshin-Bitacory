/* Bitácora Genshin 5.0.0 — diálogo «Exportar para IA» (JSON / Markdown + patrón de nombre).
 * El texto y el nombre de archivo los genera js/services/exporter.js; aquí solo se pinta,
 * se copia al portapapeles y se descarga.
 */
import { selectSelected } from '../state/store.js';
import {
  buildAIExport, extensionFor, getExportPattern, setExportPattern, resolveExportFilename, GOODExportError
} from '../services/exporter.js';
import { $, toast, download } from './dom.js';

let getState;

const selected = () => selectSelected(getState());
const includeImages = () => $('#exportIncludeImage').checked;

const payload = () => {
  try {
    return buildAIExport(selected(), $('#format').value, new Date(), { includeImages: includeImages() });
  } catch (error) {
    if (!(error instanceof GOODExportError)) throw error;
    toast(error.message);
    return '';
  }
};

function refreshFilename() {
  const filename = resolveExportFilename(
    $('#exportPattern').value || getExportPattern(),
    selected(),
    extensionFor($('#format').value)
  );
  $('#exportFilenamePreview').textContent = filename;
  return filename;
}

function refresh() {
  $('#exportText').value = payload();
  refreshFilename();
}

export function open() {
  $('#format').value = 'md';
  $('#exportPattern').value = getExportPattern();
  refresh();
  $('#exportDialog').showModal();
}

export function mount({ store }) {
  getState = store.getState;
  const dialog = $('#exportDialog');

  // Control de visibilidad del checkbox según el formato
  const formatSelect = $('#format');
  const includeImageLabel = $('#exportIncludeImageLabel');
  const updateCheckboxVisibility = () => {
    if (formatSelect.value === 'json') {
      includeImageLabel.style.display = 'block';
    } else {
      includeImageLabel.style.display = 'none';
      $('#exportIncludeImage').checked = false;
    }
  };
  formatSelect.addEventListener('change', updateCheckboxVisibility);
  updateCheckboxVisibility(); // Estado inicial

  dialog.addEventListener('change', e => {
    if (e.target.id === 'format') refresh();
  });

  dialog.addEventListener('input', e => {
    if (e.target.id !== 'exportPattern') return;
    setExportPattern(e.target.value);
    refreshFilename();
  });

  dialog.addEventListener('click', async e => {
    const chip = e.target.closest('.token-chip');
    if (chip) {
      const input = $('#exportPattern');
      const token = chip.dataset.token || '';
      input.value = input.value ? `${input.value}_${token}` : token;
      setExportPattern(input.value);
      refreshFilename();
      return;
    }
    if (e.target.closest('#downloadBtn')) {
      const text = payload();
      if (text) download(text, refreshFilename(), 'text/plain');
      return;
    }
    if (e.target.closest('#copyBtn')) {
      if (!$('#exportText').value) return;
      try {
        await navigator.clipboard.writeText($('#exportText').value);
        toast('Copiado al portapapeles');
      } catch {
        $('#exportText').select();
        toast(document.execCommand('copy') ? 'Copiado' : 'Selecciona y copia el texto manualmente');
      }
    }
  });
}
