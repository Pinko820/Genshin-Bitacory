/* Exportación de personajes al formato GOOD. Módulo puro, sin DOM ni almacenamiento. */
import { n } from '../domain/core.js';
import { GOOD_WEAPON_NAMES } from '../../data/weapons.js';
import { GOOD_ARTIFACT_SET_NAMES, GOOD_CHARACTER_NAMES } from '../../data/goodNames.js';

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

const keyMap = names => new Map(Object.entries(names).map(([name, key]) =>
  [normalizedName(name), key]
));

const GOOD_WEAPON_KEYS = keyMap(GOOD_WEAPON_NAMES);
const GOOD_ARTIFACT_SET_KEYS = keyMap(GOOD_ARTIFACT_SET_NAMES);
const GOOD_CHARACTER_KEYS = keyMap(GOOD_CHARACTER_NAMES);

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

export function buildGOODExport(characters, options = {}) {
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

    if (options?.includeImages && character.imagen) charObj.imagen = character.imagen;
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
