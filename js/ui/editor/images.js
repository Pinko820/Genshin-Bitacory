/* Carga, validación, caché y subida de imágenes del personaje. */
import { cloud } from '../../services/cloud.js';
import {
  removeCachedImage, fileToDataUrl, MAX_IMAGE_BYTES
} from '../../services/images.js';
import { $, toast, cacheImageOrWarn } from '../dom.js';

export function createImageController({ getDraft, setDraftImage, clearDraftImage, renderPreview }) {
  const setStatus = text => {
    const el = $('#editorImgStatus');
    if (el) el.textContent = text;
  };

  const draftName = () => $('[data-path="nombre"]')?.value.trim() || getDraft()?.nombre || '';

  async function load(file) {
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      toast('La imagen supera el máximo de 3 MB');
      return;
    }
    const charName = draftName();
    setStatus('Procesando imagen en caché local...');
    let dataUrl;
    try {
      dataUrl = await fileToDataUrl(file);
    } catch (err) {
      setStatus(err.message);
      return;
    }
    const urlInput = $('[data-path="imagen"]');
    if (urlInput) urlInput.value = dataUrl;
    setDraftImage(dataUrl);
    if (charName) cacheImageOrWarn(charName, dataUrl);
    renderPreview();

    if (!charName) {
      setStatus('✓ Imagen aplicada desde caché local');
      return;
    }
    try {
      setStatus('Sincronizando con el gestor híbrido...');
      const { uploaded } = await cloud.saveImage(charName, file);
      setStatus(uploaded ? '✓ Imagen guardada en caché y Storage' : '✓ Guardada localmente. Se subirá al conectar.');
    } catch (err) {
      setStatus('✓ Guardada localmente (' + err.message + ')');
    }
  }

  function clear() {
    const charName = draftName();
    const urlInput = $('[data-path="imagen"]');
    if (urlInput) urlInput.value = '';
    clearDraftImage();
    if (charName) removeCachedImage(charName);
    setStatus('Icono elemental restaurado.');
    renderPreview();
  }

  return { load, clear };
}
