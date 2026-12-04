/* Bitácora Genshin 5.0.0 — utilidades compartidas de la capa de UI (las únicas que tocan el DOM
 * de forma genérica). Los módulos de js/ui/* las importan en lugar de duplicarlas.
 */
import { GSets } from '../sets.js';
import { esc } from '../domain/core.js';
import { cacheImage, resolveCharacterImage } from '../services/images.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

let toastTimer = null;
export function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

/** Única función que dispara descargas. Acepta texto o Blob. */
export function download(content, name, mime = 'text/plain') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

/** Lienzo del DOM para exporter.renderSnapshotPNG (compatible con todos los navegadores). */
export const domCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

const ELEMENT_ICONS = { Electro: 'ϟ', Pyro: '♨', Hydro: '◉', Cryo: '❄', Dendro: '❀', Geo: '⬡', Anemo: '✧' };
export const icon = el => ELEMENT_ICONS[el] || '✦';

export function avatarMarkup(c, big = false) {
  const el = c?.elemento || 'Anemo';
  const img = resolveCharacterImage(c);
  const cls = `avatar ${big ? 'big ' : ''}${esc(el.toLowerCase())}`;
  return `<span class="${cls}">${img ? `<img src="${esc(img)}" alt="${esc(c?.nombre || 'Personaje')}">` : icon(el)}</span>`;
}

/** HTML de los bonos de conjunto activos (motor puro en js/sets.js). */
export const setBonusesMarkup = (c, opts = {}) => GSets.renderHTML(c, opts);

/** Guarda una imagen en la caché local avisando si la cuota está llena. */
export function cacheImageOrWarn(nombre, url) {
  try {
    cacheImage(nombre, url);
  } catch {
    toast('Caché local de imágenes llena; se usará en esta sesión');
  }
}
