/* Exportación e importación de personajes en formato GOOD. Módulo puro, sin DOM ni almacenamiento. */
import { n } from '../domain/core.js';
import { GOOD_WEAPON_NAMES } from '../../data/weapons.js';
import {
  GOOD_ARTIFACT_SET_NAMES, GOOD_CHARACTER_NAMES, GOOD_CHARACTER_METADATA
} from '../../data/goodNames.js';
import { calculateCharacterStats, FIVE_STAR_CHARACTERS } from '../../data/characterBaseStats.js';
import { calculateWeaponStats, getWeaponStatsByKey } from '../../data/weaponBaseStats.js';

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

/**
 * Calcula el valor principal aproximado de un artefacto seg�n su stat, nivel y rareza.
 * Basado en f�rmulas est�ndar de Genshin Impact.
 */
function calcMainStat(statKey, level, rarity) {
  // Valores base por rareza en nivel 0
  const baseByRarity = {
    3: { hp: 299, hp_: 4.1, atk: 19, atk_: 4.1, def: 19, def_: 5.1, eleMas: 19, enerRech_: 4.5, critRate_: 3.1, critDMG_: 6.2, heal_: 3.5 },
    4: { hp: 399, hp_: 4.7, atk: 23, atk_: 4.7, def: 23, def_: 5.8, eleMas: 21, enerRech_: 5.2, critRate_: 3.5, critDMG_: 7.0, heal_: 3.9 },
    5: { hp: 478, hp_: 5.3, atk: 28, atk_: 5.3, def: 28, def_: 6.6, eleMas: 23, enerRech_: 5.8, critRate_: 3.9, critDMG_: 7.8, heal_: 4.7 }
  };

  // Incremento por nivel (aproximado)
  const incPerLevel = {
    hp: 24.5, hp_: 0.34, atk: 1.6, atk_: 0.34, def: 1.6, def_: 0.42,
    eleMas: 1.7, enerRech_: 0.4, critRate_: 0.28, critDMG_: 0.56, heal_: 0.28,
    pyro_dmg_: 0.34, hydro_dmg_: 0.34, electro_dmg_: 0.34, cryo_dmg_: 0.34,
    anemo_dmg_: 0.34, geo_dmg_: 0.34, dendro_dmg_: 0.34, physical_dmg_: 0.34
  };

  const base = baseByRarity[rarity] || baseByRarity[5];
  const inc = incPerLevel[statKey] || 0;
  const baseVal = base[statKey] || 0;
  const effectiveLevel = level > 0 ? level : 0;

  return Math.round(baseVal + inc * effectiveLevel);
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

/* ---------- Importación desde formato GOOD (Irminsul / GO) ---------- */

const GOOD_TO_SLOT = {
  flower: 'Flor',
  plume: 'Pluma',
  sands: 'Reloj',
  goblet: 'Cáliz',
  circlet: 'Tiara'
};

const GOOD_TO_STAT = {
  hp: 'Vida',
  hp_: 'Vida %',
  atk: 'ATQ',
  atk_: 'ATQ %',
  def: 'DEF',
  def_: 'DEF %',
  eleMas: 'Maestría Elemental',
  enerRech_: 'Recarga de Energía %',
  critRate_: 'Prob. CRIT %',
  critDMG_: 'Daño CRIT %',
  heal_: 'Bono de Curación %',
  physical_dmg_: 'Bono de Daño Físico',
  pyro_dmg_: 'Bono de Daño Pyro',
  hydro_dmg_: 'Bono de Daño Hydro',
  electro_dmg_: 'Bono de Daño Electro',
  cryo_dmg_: 'Bono de Daño Cryo',
  anemo_dmg_: 'Bono de Daño Anemo',
  geo_dmg_: 'Bono de Daño Geo',
  dendro_dmg_: 'Bono de Daño Dendro'
};

const TRAVELER_ELEMENT_MAP = {
  TravelerAnemo: 'Anemo',
  TravelerGeo: 'Geo',
  TravelerElectro: 'Electro',
  TravelerHydro: 'Hydro',
  TravelerPyro: 'Pyro',
  TravelerCryo: 'Cryo',
  TravelerDendro: 'Dendro'
};

const spanishNameScore = name => {
  const clean = String(name ?? '');
  if (/[áéíóúñü]/i.test(clean)) return 2;
  if (/\b(de|del|la|el|los|las|y|en|por|para|con|sin|gran|hoja|espada|lanza|arco|báculo|códice|grimorio|guía|púa|garrote|flauta|cazadora|cazador|reina|rey|sombra|juramento|oración|canto|huso|corte|perdición|luna|cielo|mar|agua|hielo|fuego|trueno|viento|bosque|caída|relicario)\b/i.test(clean)) return 2;
  return 0;
};

const reverseKeyMap = names => {
  const map = new Map();
  const scores = new Map();
  for (const [name, key] of Object.entries(names)) {
    const score = spanishNameScore(name) || (normalizedName(name) !== normalizedName(key) ? 1 : 0);
    if (!map.has(key) || score > scores.get(key)) {
      map.set(key, name);
      scores.set(key, score);
    }
  }
  return map;
};

const GOOD_KEY_TO_CHAR = reverseKeyMap(GOOD_CHARACTER_NAMES);
const GOOD_KEY_TO_WEAPON = reverseKeyMap(GOOD_WEAPON_NAMES);
const GOOD_KEY_TO_SET = reverseKeyMap(GOOD_ARTIFACT_SET_NAMES);

const ASCENSION_MAX_LEVEL = [20, 40, 50, 60, 70, 80, 90];

export function isGOODFormat(obj) {
  if (!obj || typeof obj !== 'object') return false;
  if (obj.format === 'GOOD') return true;
  if (Array.isArray(obj.characters) || Array.isArray(obj.artifacts) || Array.isArray(obj.weapons)) return true;
  return Array.isArray(obj) && obj.length > 0 && ('setKey' in obj[0] || ('key' in obj[0] && 'ascension' in obj[0]));
}

export function parseGOODImport(rawObj) {
  const isBareArtifacts = Array.isArray(rawObj) && rawObj[0]?.setKey;
  const chars = Array.isArray(rawObj?.characters) ? rawObj.characters : [];
  const weapons = Array.isArray(rawObj?.weapons) ? rawObj.weapons : [];
  const artifacts = isBareArtifacts ? rawObj : (Array.isArray(rawObj?.artifacts) ? rawObj.artifacts : []);

  const charEntries = chars.length
    ? chars
    : [...new Set([
        ...weapons.map(w => w?.location),
        ...artifacts.map(a => a?.location)
      ].filter(Boolean))].map(key => ({ key, level: 90, ascension: 6, constellation: 0 }));

  return charEntries.map((c, charIndex) => {
    const rawKey = String(c.key ?? '').trim();
    const isTraveler = rawKey.startsWith('Traveler');
    const travelerElement = TRAVELER_ELEMENT_MAP[rawKey];
    const lookupKey = isTraveler ? 'Traveler' : rawKey;
    const metadata = GOOD_CHARACTER_METADATA[rawKey] || {};
    const nombre = GOOD_KEY_TO_CHAR.get(rawKey)
      || GOOD_KEY_TO_CHAR.get(lookupKey)
      || (travelerElement ? `Viajero ${travelerElement}` : rawKey);

    const charLevel = n(c.level) || 1;
    const charAscension = n(c.ascension) || 0;
    const maxLvl = ASCENSION_MAX_LEVEL[charAscension] ?? 90;
    const nivel = `${charLevel}/${maxLvl}`;
    
    // Calculate base stats from character level
    const baseStats = calculateCharacterStats(rawKey, charLevel, charAscension);
    
    // Match location: exact key, or Traveler alias, or empty location (assign to first/only char)
    const matchesLocation = loc => {
      if (!loc) return charEntries.length === 1 || charIndex === 0;
      return loc === rawKey || (isTraveler && loc === 'Traveler');
    };

    const equippedWeapon = weapons.find(w => matchesLocation(w?.location));
    let arma = undefined;
    if (equippedWeapon) {
      const weaponGoodKey = equippedWeapon.key;
      const weaponName = GOOD_KEY_TO_WEAPON.get(weaponGoodKey) || weaponGoodKey;
      const weaponLevel = n(equippedWeapon.level) || 1;
      const weaponAscension = n(equippedWeapon.ascension) || 0;
      const weaponMaxLvl = ASCENSION_MAX_LEVEL[weaponAscension] ?? 90;
      const weaponStats = calculateWeaponStats(weaponGoodKey, weaponLevel, weaponAscension);
      
      arma = {
        nombre: weaponName,
        nivel: `${weaponLevel}/${weaponMaxLvl}`,
        refinamiento: n(equippedWeapon.refinement) || 1,
        ataqueBase: weaponStats.ataqueBase,
        subestadistica: weaponStats.subestadistica
      };
    }

    const artefactos = artifacts
      .filter(a => matchesLocation(a?.location))
      .map(a => {
        const goodMainStatKey = a.mainStatKey || 'hp';
        const mainStatKey = GOOD_TO_STAT[goodMainStatKey] || goodMainStatKey || 'Vida';
        // Calcular valor principal basado en nivel, rareza y tipo de stat (aprox. Genshin)
        const lvl = n(a.level) || 0;
        const rar = [3, 4, 5].includes(n(a.rarity)) ? n(a.rarity) : 5;
        const mainStatValue = a.mainStatValue ?? a.value ?? calcMainStat(goodMainStatKey, lvl, rar);

        return {
          ranura: GOOD_TO_SLOT[a.slotKey] || 'Flor',
          conjunto: GOOD_KEY_TO_SET.get(a.setKey) || a.setKey,
          rareza: rar,
          nivel: lvl,
          principal: {
            tipo: mainStatKey,
            valor: mainStatValue
          },
          secundarias: (Array.isArray(a.substats) ? a.substats : [])
            .filter(s => s?.key)
            .map(s => ({
              tipo: GOOD_TO_STAT[s.key] || s.key,
              valor: n(s.value)
            }))
        };
      });

    // Default values for derived fields
    const is5Star = FIVE_STAR_CHARACTERS.has(rawKey);
    const defaultAmistad = is5Star ? 6 : 4; // Rough defaults
    const defaultPerfil = 'personalizado';

    return {
      ...(c.id ? { id: c.id } : {}),
      nombre,
      elemento: c.elemento || metadata.elemento || travelerElement || 'Anemo',
      rareza: c.rareza ?? metadata.rareza ?? (is5Star ? 5 : 4),
      nivel,
      constelacion: n(c.constellation),
      amistad: defaultAmistad,
      aquelarres: [],
      talentos: {
        normal: n(c.talent?.auto) || 1,
        elemental: n(c.talent?.skill) || 1,
        definitiva: n(c.talent?.burst) || 1
      },
      atributos: {
        vida: { base: baseStats.hp, extra: 0 },
        ataque: { base: baseStats.atk, extra: 0 },
        defensa: { base: baseStats.def, extra: 0 },
        maestria: 0,
        probCrit: 5,
        danoCrit: 50,
        recarga: 100,
        bonos: []
      },
      ...(arma ? { arma } : {}),
      ...(artefactos.length ? { artefactos } : {}),
      perfil: defaultPerfil,
      conjuntosActivos: {
        version: 1,
        tipo: 'sin_bono',
        patron: '0',
        equipadas: 0,
        maxPiezas: 0,
        sinConjunto: ['Flor', 'Pluma', 'Reloj', 'Cáliz', 'Tiara'],
        conjuntos: [],
        bonosActivos: [],
        sueltas: []
      }
    };
  });
}