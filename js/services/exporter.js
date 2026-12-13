/* Bitácora Genshin 5.0.0 — servicio de exportación / importación.
 *
 * Sin DOM: recibe personajes y opciones, devuelve cadenas, objetos o Promesas<Blob>.
 * La UI se encarga de mostrar el texto, disparar la descarga y pintar mensajes.
 *
 *  - Exportar para IA (JSON estructurado o Markdown) ........ buildAIExport()
 *  - Nombre de archivo según el patrón del usuario .......... resolveExportFilename()
 *  - Patrón persistido en localStorage ...................... getExportPattern() / setExportPattern()
 *  - Importar JSON (validación + fusión) .................... parseImport()
 *  - Respaldo integral JSON ................................. buildBackup()
 *  - Captura PNG de la ficha (canvas) ....................... renderSnapshotPNG()
 */
import { derived, markdown } from '../domain/analyzer.js';
import {
  DEFAULT_EXPORT_PATTERN, formatExportFilename, normalizeWithImage, uid, fmt, setSummaryOf
} from '../domain/core.js';
import { buildGOODExport, GOODExportError, isGOODFormat, parseGOODImport } from './goodExporter.js';

export { GOODExportError };

/* ---------- Patrón de nombre de archivo ---------- */

const EXPORT_PATTERN_KEY = 'bitacora_export_pattern_v46';

export function getExportPattern() {
  try {
    return localStorage.getItem(EXPORT_PATTERN_KEY) || DEFAULT_EXPORT_PATTERN;
  } catch {
    return DEFAULT_EXPORT_PATTERN;
  }
}

export function setExportPattern(pattern) {
  const clean = String(pattern ?? '').trim() || DEFAULT_EXPORT_PATTERN;
  try {
    localStorage.setItem(EXPORT_PATTERN_KEY, clean);
  } catch {}
  return clean;
}

/** Patrón explícito o, si está vacío, el guardado por el usuario. */
export function resolveExportFilename(pattern, target, ext) {
  return formatExportFilename(String(pattern ?? '').trim() || getExportPattern(), target, ext);
}

/** Texto listo para pegar en una IA: JSON con análisis derivado, ficha Markdown o JSON GOOD. */
export function buildAIExport(characters, format = 'json', now = new Date(), options = {}) {
  if (format === 'good') return buildGOODExport(characters, options);
  if (format === 'json') {
    return JSON.stringify(
      {
        schema: 'genshin-bitacora',
        version: 5,
        exportedAt: now.toISOString(),
        personajes: characters.map(c => {
          const obj = { ...c, analisis: derived(c) };
          if (!options?.includeImages) delete obj.imagen;
          return obj;
        })
      },
      null,
      2
    );
  }
  return characters.map(markdown).join('\n\n---\n\n');
}

export const extensionFor = format => (format === 'json' || format === 'good' ? 'json' : 'md');

/* ---------- Respaldo ---------- */

export function buildBackup(characters, now = new Date()) {
  return {
    payload: JSON.stringify(
      { schema: 'genshin-bitacora', version: 5, exportedAt: now.toISOString(), personajes: characters },
      null,
      2
    ),
    filename: 'genshin-bitacora-respaldo-' + now.toISOString().slice(0, 10) + '.json'
  };
}

/* ---------- Importar ---------- */

export const IMPORT_MAX_BYTES = 5e6;
export const IMPORT_MAX_CHARACTERS = 500;

/**
 * Valida un JSON (v1–v5, formato GOOD, arreglo o personaje individual) y lo combina con la colección actual.
 * mode: 'merge' (actualiza IDs o nombres coincidentes) | 'append' (copias nuevas) | 'replace'.
 * Devuelve { characters, incoming, activeId }. Lanza Error con mensaje para el usuario.
 */
export function parseImport(raw, { mode = 'merge', current = [] } = {}) {
  const text = String(raw ?? '');
  if (text.length > IMPORT_MAX_BYTES) throw Error('El JSON supera el límite de 5 MB');
  const obj = JSON.parse(text);

  let arr;
  if (isGOODFormat(obj)) {
    arr = parseGOODImport(obj);
  } else {
    if (obj && obj.schema && obj.schema !== 'genshin-bitacora') throw Error('Esquema JSON no reconocido');
    arr = Array.isArray(obj) ? obj : Array.isArray(obj?.personajes) ? obj.personajes : [obj];
  }

  if (!arr.length) throw Error('No hay personajes en el archivo');
  if (arr.length > IMPORT_MAX_CHARACTERS) throw Error('Máximo 500 personajes por importación');
  const incoming = arr.map(normalizeWithImage);
  const next = mode === 'replace' ? [] : [...current];
  incoming.forEach(c => {
    if (mode === 'append') {
      c.id = uid();
      next.push(c);
      return;
    }
    const idx = next.findIndex(x => x.id === c.id || x.nombre.toLowerCase() === c.nombre.toLowerCase());
    if (idx >= 0) {
      c.id = next[idx].id;
      next[idx] = c;
    } else {
      next.push(c);
    }
  });
  return { characters: next, incoming, activeId: incoming[0]?.id || next[0]?.id || null };
}

/* ---------- Captura PNG ---------- */

const W = 1100,
  H = 820;

/** Lienzo por defecto: OffscreenCanvas (no toca el documento). La UI puede inyectar otro. */
function defaultCanvas(width, height) {
  if (typeof OffscreenCanvas === 'undefined') throw new Error('Este navegador no admite captura PNG.');
  return new OffscreenCanvas(width, height);
}

function toPngBlob(canvas) {
  if (typeof canvas.convertToBlob === 'function') return canvas.convertToBlob({ type: 'image/png' });
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}

/** Dibuja la tarjeta del personaje y devuelve Promise<Blob> (PNG). */
export async function renderSnapshotPNG(c, { createCanvas = defaultCanvas, title = '✦ BITÁCORA GENSHIN' } = {}) {
  const d = derived(c),
    canvas = createCanvas(W, H),
    ctx = canvas.getContext('2d');
  ctx.fillStyle = '#10152c';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1e2548';
  ctx.fillRect(36, 38, 1028, 744);
  ctx.fillStyle = '#b8a1ff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(title, 72, 94);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(c.nombre.slice(0, 23), 72, 176);
  ctx.font = '25px sans-serif';
  ctx.fillStyle = '#aab7d4';
  ctx.fillText(`${c.elemento}  ·  ${c.rareza}★  ·  Nivel ${c.nivel}  ·  C${c.constelacion}`, 72, 223);
  const stats = [
    ['VIDA', fmt(d.vida)],
    ['ATQ', fmt(d.ataque)],
    ['DEF', fmt(d.defensa)],
    ['MAESTRÍA', fmt(c.atributos.maestria)],
    ['PROB. CRIT', fmt(c.atributos.probCrit) + '%'],
    ['DAÑO CRIT', fmt(c.atributos.danoCrit) + '%'],
    ['RECARGA', fmt(c.atributos.recarga) + '%'],
    ['CV SUBSTATS', fmt(d.cv)]
  ];
  stats.forEach(([k, v], i) => {
    const x = 72 + (i % 4) * 245,
      y = 290 + Math.floor(i / 4) * 122;
    ctx.fillStyle = '#30385a';
    ctx.fillRect(x, y, 226, 98);
    ctx.fillStyle = '#b7bed6';
    ctx.font = '16px sans-serif';
    ctx.fillText(k, x + 16, y + 30);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(v, x + 16, y + 70);
  });
  ctx.fillStyle = '#e2d6ff';
  ctx.font = 'bold 23px sans-serif';
  ctx.fillText('⚔ ' + (c.arma?.nombre || 'Sin arma').slice(0, 46), 72, 584);
  ctx.fillStyle = '#b7bed6';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Talentos: ${c.talentos.normal} / ${c.talentos.elemental} / ${c.talentos.definitiva}`, 72, 622);
  const setText = setSummaryOf(c);
  if (setText) {
    ctx.fillStyle = '#81d8cf';
    ctx.fillText('⬡ Conjuntos: ' + setText.slice(0, 56), 72, 660);
  }
  ctx.fillStyle = '#b7bed6';
  ctx.fillText('CV = valor crítico de subestadísticas de artefactos · Archivo personal', 72, 725);
  const blob = await toPngBlob(canvas);
  if (!blob) throw new Error('No se pudo generar la imagen');
  return blob;
}