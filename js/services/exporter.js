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
  DEFAULT_EXPORT_PATTERN, formatExportFilename, normalizeWithImage, uid, fmt, n, setSummaryOf
} from '../domain/core.js';
import { GOOD_WEAPON_NAMES } from '../../data/weapons.js';
import { GOOD_ARTIFACT_SET_NAMES, GOOD_CHARACTER_NAMES } from '../../data/goodNames.js';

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

/* ---------- Exportar para IA ---------- */

const GOOD_SLOTS = {
  Flor: 'flower',
  Pluma: 'plume',
  Reloj: 'sands',
  Cáliz: 'goblet',
  Tiara: 'circlet'
};

const GOOD_STATS = {
  'Vida': 'hp',
  'Vida %': 'hp_',
  'ATQ': 'atk',
  'ATQ %': 'atk_',
  'DEF': 'def',
  'DEF %': 'def_',
  'Maestría Elemental': 'eleMas',
  'Recarga de Energía %': 'enerRech_',
  'Prob. CRIT %': 'critRate_',
  'Daño CRIT %': 'critDMG_',
  'Bono de Curación %': 'heal_',
  'Bono de Daño Físico': 'physical_dmg_',
  'Bono de Daño Pyro': 'pyro_dmg_',
  'Bono de Daño Hydro': 'hydro_dmg_',
  'Bono de Daño Electro': 'electro_dmg_',
  'Bono de Daño Cryo': 'cryo_dmg_',
  'Bono de Daño Anemo': 'anemo_dmg_',
  'Bono de Daño Geo': 'geo_dmg_',
  'Bono de Daño Dendro': 'dendro_dmg_'
};

const GOOD_MAIN_STAT_KEYS = new Set([
  'hp', 'hp_', 'atk', 'atk_', 'def_', 'eleMas', 'enerRech_', 'critRate_', 'critDMG_',
  'heal_', 'physical_dmg_', 'pyro_dmg_', 'hydro_dmg_', 'electro_dmg_', 'cryo_dmg_',
  'anemo_dmg_', 'geo_dmg_', 'dendro_dmg_'
]);
const GOOD_SUBSTAT_KEYS = new Set([
  'hp', 'hp_', 'atk', 'atk_', 'def', 'def_', 'eleMas', 'enerRech_', 'critRate_', 'critDMG_'
]);

const GOOD_ASCENSION_BY_MAX_LEVEL = { 20: 0, 40: 1, 50: 2, 60: 3, 70: 4, 80: 5, 90: 6 };
const normalizedName = name => String(name ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const GOOD_WEAPON_KEYS = new Map(Object.entries(GOOD_WEAPON_NAMES).map(([name, key]) =>
  [normalizedName(name), key]
));
const GOOD_ARTIFACT_SET_KEYS = new Map(Object.entries(GOOD_ARTIFACT_SET_NAMES).map(([name, key]) =>
  [normalizedName(name), key]
));
const GOOD_CHARACTER_KEYS = new Map(Object.entries(GOOD_CHARACTER_NAMES).map(([name, key]) =>
  [normalizedName(name), key]
));
const GOOD_WEAPON_KEY_SET = new Set(GOOD_WEAPON_KEYS.values());
const GOOD_ARTIFACT_SET_KEY_SET = new Set(GOOD_ARTIFACT_SET_KEYS.values());
const GOOD_CHARACTER_KEY_SET = new Set([
  ...GOOD_CHARACTER_KEYS.values(),
  'TravelerAnemo', 'TravelerGeo', 'TravelerElectro', 'TravelerHydro', 'TravelerPyro',
  'TravelerCryo', 'TravelerDendro'
]);

export class GOODExportError extends Error {
  constructor(message) {
    super(message);
    this.name = 'GOODExportError';
  }
}

function goodLevel(value) {
  return n(String(value ?? '').split('/')[0]);
}

function goodAscension(value) {
  const parts = String(value ?? '').split('/');
  const maxLevel = n(parts[1] ?? parts[0]);
  return GOOD_ASCENSION_BY_MAX_LEVEL[maxLevel] ?? 0;
}

function goodStatKey(type) {
  return GOOD_STATS[String(type ?? '').trim()] || '';
}

function goodInternalKey(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '');
}

function goodSetKey(name) {
  const clean = String(name ?? '').trim();
  const key = GOOD_ARTIFACT_SET_KEYS.get(normalizedName(clean)) || goodInternalKey(clean);
  if (!GOOD_ARTIFACT_SET_KEY_SET.has(key))
    throw new GOODExportError(`No se reconoce el conjunto "${clean}" para GOOD.`);
  return key;
}

function goodWeaponKey(name) {
  const clean = String(name ?? '').trim();
  const key = GOOD_WEAPON_KEYS.get(normalizedName(clean)) || goodInternalKey(clean);
  if (!GOOD_WEAPON_KEY_SET.has(key))
    throw new GOODExportError(`No se reconoce el arma "${clean}" para GOOD.`);
  return key;
}

function goodCharacterKey(character) {
  const clean = String(character.nombre ?? '').trim();
  const nameKey = normalizedName(clean);
  const knownKey = GOOD_CHARACTER_KEYS.get(nameKey);
  if (knownKey) return knownKey;

  if (['aether', 'eter', 'lumine', 'lumina', 'traveler', 'viajero', 'viator', 'viatrix'].includes(nameKey)) {
    const element = String(character.elemento ?? '').toLowerCase();
    const suffix = {
      anemo: 'Anemo',
      geo: 'Geo',
      electro: 'Electro',
      hydro: 'Hydro',
      pyro: 'Pyro',
      cryo: 'Cryo',
      dendro: 'Dendro'
    }[element];
    if (suffix) return 'Traveler' + suffix;
  }

  const key = goodInternalKey(clean);
  if (!GOOD_CHARACTER_KEY_SET.has(key))
    throw new GOODExportError(`No se reconoce el personaje "${clean}" para GOOD.`);
  return key;
}

function buildGOODExport(characters, options = {}) {
  const output = {
    format: 'GOOD',
    dbVersion: 26,
    source: 'Genshin-Bitacory',
    version: 3,
    characters: [],
    weapons: [],
    artifacts: [],
    generatedBuildList: {},
    optConfigs: {},
    buildTcs: {},
    charMetas: {},
    builds: {},
    teamchars: {},
    teams: {},
    dbMeta: {}
  };

  characters.forEach(character => {
    const characterKey = goodCharacterKey(character);
    if (!characterKey) return;

    const charObj = {
      key: characterKey,
      level: goodLevel(character.nivel),
      ascension: goodAscension(character.nivel),
      talent: {
        auto: n(character.talentos?.normal),
        skill: n(character.talentos?.elemental),
        burst: n(character.talentos?.definitiva)
      },
      constellation: n(character.constelacion),
      id: character.id
    };

    if (options?.includeImages && character.imagen) {
      charObj.imagen = character.imagen;
    }

    output.characters.push(charObj);

    const weapon = character.arma;
    if (weapon?.nombre) {
      output.weapons.push({
        key: goodWeaponKey(weapon.nombre),
        level: goodLevel(weapon.nivel),
        ascension: goodAscension(weapon.nivel),
        refinement: n(weapon.refinamiento) || 1,
        location: characterKey.startsWith('Traveler') ? 'Traveler' : characterKey
      });
    }

    (Array.isArray(character.artefactos) ? character.artefactos : []).forEach(artifact => {
      if (!artifact) return;
      const hasData = artifact.nombre || artifact.conjunto || n(artifact.nivel) ||
        artifact.principal?.tipo || (Array.isArray(artifact.secundarias) && artifact.secundarias.length);
      if (!hasData) return;

      const mainStatKey = goodStatKey(artifact.principal?.tipo);
      if (!GOOD_MAIN_STAT_KEYS.has(mainStatKey))
        throw new GOODExportError(`La estadística principal del artefacto "${artifact.nombre || artifact.ranura}" no es válida para GOOD.`);
      const slotKey = GOOD_SLOTS[artifact.ranura];
      if (!slotKey)
        throw new GOODExportError(`La ranura del artefacto "${artifact.nombre || artifact.ranura}" no es válida para GOOD.`);

      output.artifacts.push({
        setKey: goodSetKey(artifact.conjunto),
        rarity: [3, 4, 5].includes(n(artifact.rareza)) ? n(artifact.rareza) : 5,
        level: n(artifact.nivel),
        slotKey,
        mainStatKey,
        substats: (Array.isArray(artifact.secundarias) ? artifact.secundarias : [])
          .map(stat => ({ key: goodStatKey(stat?.tipo), value: n(stat?.valor) }))
          .filter(stat => GOOD_SUBSTAT_KEYS.has(stat.key)),
        location: characterKey.startsWith('Traveler') ? 'Traveler' : characterKey
      });
    });
  });

  return JSON.stringify(output, null, 2);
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
 * Valida un JSON (v1–v5, arreglo o personaje individual) y lo combina con la colección actual.
 * mode: 'merge' (actualiza IDs coincidentes) | 'append' (copias nuevas) | 'replace'.
 * Devuelve { characters, incoming, activeId }. Lanza Error con mensaje para el usuario.
 */
export function parseImport(raw, { mode = 'merge', current = [] } = {}) {
  const text = String(raw ?? '');
  if (text.length > IMPORT_MAX_BYTES) throw Error('El JSON supera el límite de 5 MB');
  const obj = JSON.parse(text);
  if (obj && obj.schema && obj.schema !== 'genshin-bitacora') throw Error('Esquema JSON no reconocido');
  const arr = Array.isArray(obj) ? obj : Array.isArray(obj?.personajes) ? obj.personajes : [obj];
  if (!arr.length) throw Error('No hay personajes en el archivo');
  if (arr.length > IMPORT_MAX_CHARACTERS) throw Error('Máximo 500 personajes por importación');
  const incoming = arr.map(normalizeWithImage);
  const next = mode === 'replace' ? [] : [...current];
  incoming.forEach(c => {
    if (mode === 'append') c.id = uid();
    const idx = next.findIndex(x => x.id === c.id);
    if (idx >= 0) next[idx] = c;
    else next.push(c);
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
