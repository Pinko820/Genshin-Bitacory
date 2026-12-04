/* Bitácora Genshin 5.0.0 — servicio de imágenes (caché local + gestor híbrido).
 *
 * Sin DOM: solo lee/escribe localStorage y devuelve datos o Promesas.
 *
 * La clave `genshin-bitacora-images-v1` guarda dos formatos históricos que se conservan tal cual:
 *  - Caché de la ficha (ui/editorModal.js): { "razor": "data:image/png;base64,..." }
 *    → clave en minúsculas, valor = URL.
 *  - Gestor híbrido / Storage (services/cloud.js): { "Razor": { name, data, storagePath, custom, updatedAt } }
 *    → clave = nombre tal cual, valor = objeto.
 * Los lectores aceptan ambos para que nunca se devuelva un objeto como URL.
 */

export const IMAGE_KEY = 'genshin-bitacora-images-v1';
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

const keyOf = name => String(name ?? '').trim().toLowerCase();
const urlOf = entry => (typeof entry === 'string' ? entry : entry?.data || '');

/** Mapa completo de imágenes guardadas ({} si no hay o está corrupto). */
export function readImageMap() {
  try {
    return JSON.parse(localStorage.getItem(IMAGE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

/** Escribe el mapa completo. Lanza si la cuota de localStorage está llena. */
export function writeImageMap(map) {
  localStorage.setItem(IMAGE_KEY, JSON.stringify(map));
}

/** URL en caché de la ficha o '' si no hay (acepta ambos formatos). */
export function getCachedImage(nombre) {
  return urlOf(readImageMap()[keyOf(nombre)]);
}

/** Guarda la URL en la caché de la ficha. Lanza si la cuota está llena. */
export function cacheImage(nombre, url) {
  if (!nombre || !url) return;
  const map = readImageMap();
  map[keyOf(nombre)] = url;
  writeImageMap(map);
}

export function removeCachedImage(nombre) {
  if (!nombre) return;
  try {
    const map = readImageMap();
    delete map[keyOf(nombre)];
    writeImageMap(map);
  } catch {}
}

/** Actualiza una entrada del gestor híbrido sin tocar las demás. */
export function putStoredImage(nombre, entry) {
  const map = readImageMap();
  map[nombre] = entry;
  writeImageMap(map);
}

/** Imagen de un personaje: campo `imagen` de la ficha → caché local → ''. */
export function resolveCharacterImage(c) {
  if (!c) return '';
  if (c.imagen) return c.imagen;
  return getCachedImage(c.nombre);
}

/** Lee un File/Blob como Data URL. */
export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(file);
  });
}
