/**
 * Build Calculator - Computes full character stats from base + weapon + artifacts + set bonuses
 * Pure module, no DOM, no storage dependencies.
 */
import { n } from '../domain/core.js';
import { calculateCharacterStats } from '../../data/characterBaseStats.js';
import { calculateWeaponStats } from '../../data/weaponBaseStats.js';
import { GOOD_ARTIFACT_SET_NAMES } from '../../data/goodNames.js';

// Reverse map: GOOD key -> Spanish name (prefer Spanish names with accents)
const spanishNameScore = name => {
  const clean = String(name ?? '');
  if (/[áéíóúñü]/i.test(clean)) return 2;
  if (/\b(de|del|la|el|los|las|y|en|por|para|con|sin|gran|hoja|espada|lanza|arco|báculo|códice|grimorio|guía|púa|garrote|flauta|cazadora|cazador|reina|rey|sombra|juramento|oración|canto|huso|corte|perdición|luna|cielo|mar|agua|hielo|fuego|trueno|viento|bosque|caída|relicario)\b/i.test(clean)) return 2;
  return 0;
};

const GOOD_KEY_TO_SET = new Map();
for (const [name, key] of Object.entries(GOOD_ARTIFACT_SET_NAMES)) {
  const score = spanishNameScore(name);
  if (!GOOD_KEY_TO_SET.has(key) || score > GOOD_KEY_TO_SET.get(key).score) {
    GOOD_KEY_TO_SET.set(key, { name, score });
  }
}

// Extract just the name
const GOOD_KEY_TO_SET_NAME = new Map();
for (const [key, { name }] of GOOD_KEY_TO_SET.entries()) {
  GOOD_KEY_TO_SET_NAME.set(key, name);
}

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
const STAT_KEY_BY_LABEL = Object.fromEntries(
  Object.entries(GOOD_TO_STAT).map(([key, label]) => [label, key])
);
/**
 * Accurate artifact main stat values per Genshin Impact formulas
 * Uses step-based progression: increases at levels 4, 8, 12, 16, 20
 * @param {string} statKey - GOOD stat key (hp, hp_, atk_, etc.)
 * @param {number} level - Artifact level (0-20)
 * @param {number} rarity - Artifact rarity (3, 4, 5)
 * @returns {number} Main stat value
 */
export function calculateArtifactMainStat(statKey, level, rarity = 5) {
  const table = ARTIFACT_MAIN_STAT_MILESTONES[rarity] || ARTIFACT_MAIN_STAT_MILESTONES[5];
  const values = table[statKey];
  if (!values) return 0;

  const effectiveLevel = Math.max(0, Math.min(20, Math.floor(level)));
  if (values.length > 6) {
    const raw = values[effectiveLevel];
    return statKey.endsWith('_') || statKey === 'eleMas'
      ? Math.round(raw * 10) / 10
      : Math.round(raw);
  }
  const milestoneIndex = effectiveLevel === 20 ? 5 : Math.floor(effectiveLevel / 4);
  const raw = values[milestoneIndex];

  return statKey.endsWith('_') || statKey === 'eleMas'
    ? Math.round(raw * 10) / 10
    : Math.round(raw);
}

const ARTIFACT_MAIN_STAT_MILESTONES = {
  3: {
    hp: [299, 398, 498, 597, 697, 1990],
    atk: [19, 25, 31, 37, 44, 126],
    def: [19, 25, 31, 37, 44, 236],
    hp_: [4.1, 9.1, 13.4, 17.7, 22.8, 27.0],
    atk_: [4.1, 9.1, 13.4, 17.7, 22.8, 27.0],
    def_: [5.1, 11.4, 16.7, 22.0, 28.4, 34.0],
    eleMas: [19, 44, 64, 83, 110, 126],
    enerRech_: [4.5, 10.0, 14.7, 19.4, 25.0, 30.0],
    critRate_: [3.1, 6.9, 10.1, 13.4, 17.3, 20.7],
    critDMG_: [6.2, 13.8, 20.2, 26.7, 34.5, 41.3],
    heal_: [3.5, 7.8, 11.4, 15.0, 19.4, 23.3],
    physical_dmg_: [5.8, 12.9, 18.9, 25.0, 32.3, 38.9],
    pyro_dmg_: [4.7, 10.5, 15.4, 20.3, 26.2, 31.1],
    hydro_dmg_: [4.7, 10.5, 15.4, 20.3, 26.2, 31.1],
    electro_dmg_: [4.7, 10.5, 15.4, 20.3, 26.2, 31.1],
    cryo_dmg_: [4.7, 10.5, 15.4, 20.3, 26.2, 31.1],
    anemo_dmg_: [4.7, 10.5, 15.4, 20.3, 26.2, 31.1],
    geo_dmg_: [4.7, 10.5, 15.4, 20.3, 26.2, 31.1],
    dendro_dmg_: [4.7, 10.5, 15.4, 20.3, 26.2, 31.1]
  },
  4: {
    hp: [478, 636, 795, 954, 1113, 3185],
    atk: [28, 37, 47, 56, 65, 207],
    def: [28, 37, 47, 56, 65, 389],
    hp_: [5.3, 11.8, 17.3, 22.8, 29.4, 35.0],
    atk_: [5.3, 11.8, 17.3, 22.8, 29.4, 35.0],
    def_: [6.6, 14.7, 21.5, 28.4, 36.6, 43.7],
    eleMas: [23, 54, 78, 101, 133, 155],
    enerRech_: [5.8, 12.9, 18.9, 25.0, 32.3, 38.9],
    critRate_: [3.9, 8.7, 12.7, 16.8, 21.7, 25.9],
    critDMG_: [7.8, 17.3, 25.4, 33.5, 43.2, 51.8],
    heal_: [4.7, 10.5, 15.4, 20.3, 26.2, 31.4],
    physical_dmg_: [7.3, 16.2, 23.7, 31.2, 40.3, 48.6],
    pyro_dmg_: [5.8, 12.9, 18.9, 25.0, 32.3, 38.9],
    hydro_dmg_: [5.8, 12.9, 18.9, 25.0, 32.3, 38.9],
    electro_dmg_: [5.8, 12.9, 18.9, 25.0, 32.3, 38.9],
    cryo_dmg_: [5.8, 12.9, 18.9, 25.0, 32.3, 38.9],
    anemo_dmg_: [5.8, 12.9, 18.9, 25.0, 32.3, 38.9],
    geo_dmg_: [5.8, 12.9, 18.9, 25.0, 32.3, 38.9],
    dendro_dmg_: [5.8, 12.9, 18.9, 25.0, 32.3, 38.9]
  },
  5: {
    hp: [
      717, 717, 717, 717,
      954, 954, 954, 954,
      1190, 1190, 1190, 1190,
      1427, 1427, 1427, 1427,
      1664, 1664, 1664, 1664,
      4780
    ],
    atk: [47, 62, 78, 94, 109, 311],
    def: [47, 62, 78, 94, 109, 584],
    hp_: [
      7.0, 7.0, 7.0, 7.0,
      15.5, 15.5, 15.5, 15.5,
      22.8, 22.8, 22.8, 22.8,
      30.0, 30.0, 30.0, 30.0,
      38.7, 38.7, 38.7, 38.7,
      46.6
    ],
    atk_: [7.0, 15.5, 22.8, 30.0, 38.7, 46.6],
    def_: [8.7, 19.4, 28.4, 37.4, 48.4, 58.3],
    eleMas: [28, 65, 93, 121, 159, 187],
    enerRech_: [7.8, 17.3, 25.4, 33.5, 43.2, 51.8],
    critRate_: [4.7, 10.4, 15.2, 20.1, 26.0, 31.1],
    critDMG_: [9.3, 20.7, 30.4, 40.1, 51.9, 62.2],
    heal_: [5.4, 12.0, 17.6, 23.2, 30.0, 35.9],
    physical_dmg_: [8.7, 19.4, 28.4, 37.4, 48.4, 58.3],
    pyro_dmg_: [7.0, 15.5, 22.8, 30.0, 38.7, 46.6],
    hydro_dmg_: [7.0, 15.5, 22.8, 30.0, 38.7, 46.6],
    electro_dmg_: [7.0, 15.5, 22.8, 30.0, 38.7, 46.6],
    cryo_dmg_: [7.0, 15.5, 22.8, 30.0, 38.7, 46.6],
    anemo_dmg_: [7.0, 15.5, 22.8, 30.0, 38.7, 46.6],
    geo_dmg_: [7.0, 15.5, 22.8, 30.0, 38.7, 46.6],
    dendro_dmg_: [7.0, 15.5, 22.8, 30.0, 38.7, 46.6]
  }
};

/**
 * Set bonus definitions: maps GOOD setKey to bonus effects
 * Each bonus: { pieces: 2|4, stats: { statKey: value } }
 */
const SET_BONUSES = {
  // Elemental DMG 2pc sets
  BlizzardStrayer: { 2: { cryo_dmg_: 15 } },
  CrimsonWitchOfFlames: { 2: { pyro_dmg_: 15 } },
  Lavawalker: { 2: { pyro_dmg_: 15 } },
  HeartOfDepth: { 2: { hydro_dmg_: 15 } },
  OceanHuedClam: { 2: { heal_: 15 } },
  ThunderingFury: { 2: { electro_dmg_: 15 } },
  Thundersoother: { 2: { electro_dmg_: 15 } },
  ViridescentVenerer: { 2: { anemo_dmg_: 15 } },
  GildedDreams: { 2: { eleMas: 80 } },
  DeepwoodMemories: { 2: { dendro_dmg_: 15 } },
  EchoesOfAnOffering: { 2: { atk_: 18 } },
  VermillionHereafter: { 2: { atk_: 18 } },
  ShimenawasReminiscence: { 2: { atk_: 18 } },
  GladiatorsFinale: { 2: { atk_: 18 } },
  MarechausseeHunter: { 2: { physical_dmg_: 25 } },
  BloodstainedChivalry: { 2: { physical_dmg_: 25 } },
  PaleFlame: { 2: { physical_dmg_: 25 } },
  RetracingBolide: { 2: { def_: 30 } },
  HuskOfOpulentDreams: { 2: { def_: 30 } },
  ArchaicPetra: { 2: { geo_dmg_: 15 } },
  TenacityOfTheMillelith: { 2: { hp_: 20 } },
  EmblemOfSeveredFate: { 2: { enerRech_: 20 } },
  NoblesseOblige: { 2: { atk_: 20 } }, // Actually Burst DMG +20%, but we approximate as ATK for stats
  Instructor: { 2: { eleMas: 80 } },
  WanderersTroupe: { 2: { eleMas: 80 } },
  MaidenBeloved: { 2: { heal_: 15 } },
  TheExile: { 2: { enerRech_: 20 } },
  DefendersWill: { 2: { def_: 30 } },
  BraveHeart: { 2: { atk_: 18 } },
  MartialArtist: { 2: { atk_: 18 } },
  Gambler: { 2: { eleMas: 80 } },
  Scholar: { 2: { enerRech_: 20 } },
  PrayersForDestiny: { 2: { eleMas: 80 } },
  PrayersForIllumination: { 2: { atk_: 18 } },
  PrayersForWisdom: { 2: { eleMas: 80 } },
  PrayersToSpringtime: { 2: { hp_: 20 } },
  TinyMiracle: { 2: { hp_: 20 } },
  TravelingDoctor: { 2: { heal_: 15 } },
  LuckyDog: { 2: { def_: 30 } },
  ResolutionOfSojourner: { 2: { atk_: 18 } },
  Adventurer: { 2: { hp_: 10 } }, // Actually HP +1000, simplified
  Berserker: { 2: { critRate_: 12 } },
  CelestialGift: { 2: { atk_: 18 } },
  NymphsDream: { 2: { hydro_dmg_: 15 } },
  NighttimeWhispersInTheEchoingWoods: { 2: { atk_: 18 } },
  DesertPavilionChronicle: { 2: { atk_: 18 } },
  FlowerOfParadiseLost: { 2: { dendro_dmg_: 15 } },
  VourukashasGlow: { 2: { hp_: 20 } },
  UnfinishedReverie: { 2: { atk_: 18 } },
  ObsidianCodex: { 2: { atk_: 18 } },
  ScrollOfTheHeroOfCinderCity: { 2: { atk_: 18 } },
  FinaleOfTheDeepGalleries: { 2: { atk_: 18 } },
  LongNightsOath: { 2: { atk_: 18 } },
  GoldenTroupe: { 2: { atk_: 20 } }, // Skill DMG +20%
  FragmentOfHarmonicWhimsy: { 2: { atk_: 18 } },
  SongOfDaysPast: { 2: { hp_: 20 } },
  SilkenMoonsSerenade: { 2: { atk_: 18 } },
  DisenchantmentInDeepShadow: { 2: { atk_: 18 } }
};

/**
 * Compute artifact set bonuses from equipped artifacts
 * @param {Array} artifacts - Array of artifact objects with { setKey, slotKey, level, rarity, mainStatKey, substats }
 * @returns {Object} { bonos: [], conjuntosActivos: { tipo, patron, equipadas, maxPiezas, conjuntos, bonosActivos, sueltas, sinConjunto } }
 */
export function computeSetBonuses(artifacts) {
  if (!artifacts || artifacts.length === 0) {
    return {
      bonos: [],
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
  }

  // Group by setKey
  const sets = {};
  const GOOD_TO_SLOT = { flower: 'Flor', plume: 'Pluma', sands: 'Reloj', goblet: 'Cáliz', circlet: 'Tiara' };

  artifacts.forEach(a => {
    const setKey = a.setKey;
    if (!sets[setKey]) sets[setKey] = { piezas: 0, ranuras: [], nombre: a.setKey };
    sets[setKey].piezas++;
    sets[setKey].ranuras.push(GOOD_TO_SLOT[a.slotKey] || a.slotKey);
  });

  // Determine active bonuses
  const bonos = [];
  const conjuntos = [];
  const bonosActivos = [];
  const sueltas = [];
  const sinConjunto = [];

  Object.entries(sets).forEach(([setKey, data]) => {
    const piezas = data.piezas;
    const bonusDef = SET_BONUSES[setKey] || {};
    const nombreEspanol = GOOD_KEY_TO_SET_NAME.get(setKey) || setKey;
    // Detect bonuses based on piece count (4pc bonus exists in-game for all sets with 4+ pieces)
    const has4pcBonus = piezas >= 4;
    const has2pcBonus = piezas >= 2 && bonusDef[2];

    if (has4pcBonus) {
      // 4-piece bonus active
      conjuntos.push({
        nombre: nombreEspanol,
        clave: setKey.toLowerCase().replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(),
        piezas: piezas, // Use actual piece count
        ranuras: data.ranuras,
        umbrales: [2, 4],
        bonosActivos: [2, 4],
        activo: true,
        faltanParaSiguiente: 0,
        catalogo: true
      });
      bonosActivos.push({ conjunto: nombreEspanol, clave: setKey.toLowerCase(), piezas: 4 });
      if (bonusDef[2]) bonosActivos.push({ conjunto: nombreEspanol, clave: setKey.toLowerCase(), piezas: 2 });
      Object.entries(bonusDef[2] || {}).forEach(([stat, val]) => bonos.push({ tipo: GOOD_TO_STAT[stat] || stat, valor: val }));
      // 4pc bonus stats would go here if we model them
    } else if (has2pcBonus) {
      // 2-piece bonus active
      conjuntos.push({
        nombre: nombreEspanol,
        clave: setKey.toLowerCase().replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(),
        piezas: piezas, // Use actual piece count
        ranuras: data.ranuras,
        umbrales: [2, 4],
        bonosActivos: [2],
        activo: true,
        faltanParaSiguiente: 2,
        catalogo: true
      });
      bonosActivos.push({ conjunto: nombreEspanol, clave: setKey.toLowerCase(), piezas: 2 });
      Object.entries(bonusDef[2]).forEach(([stat, val]) => bonos.push({ tipo: GOOD_TO_STAT[stat] || stat, valor: val }));
    } else {
      // No bonus active
      data.ranuras.forEach(r => sinConjunto.push(r));
      if (piezas === 1) {
        sueltas.push({ ranura: data.ranuras[0], conjunto: nombreEspanol });
      }
    }
  });

  // Determine pattern
  let tipo = 'sin_bono';
  let patron = '0';
  const activeConjuntos = conjuntos.filter(c => c.activo);
  if (activeConjuntos.length === 0) {
    tipo = 'sin_bono';
    patron = '0';
  } else if (activeConjuntos.length === 1) {
    if (activeConjuntos[0].piezas >= 4) {
      tipo = 'cuatro_piezas';
      patron = '5';
    } else {
      tipo = 'dos_piezas';
      patron = '2+1+1+1';
    }
  } else if (activeConjuntos.length === 2) {
    if (activeConjuntos.every(c => c.piezas === 2)) {
      tipo = 'dos_mas_dos';
      patron = '2+2+1';
    } else if (activeConjuntos.some(c => c.piezas >= 4)) {
      tipo = 'cuatro_piezas';
      patron = '4+1';
    } else {
      tipo = 'dos_piezas';
      patron = '3+1+1';
    }
  }

  return {
    bonos,
    conjuntosActivos: {
      version: 1,
      tipo,
      patron,
      equipadas: artifacts.length,
      maxPiezas: Math.max(...Object.values(sets).map(s => s.piezas), 0),
      sinConjunto: sinConjunto.length ? sinConjunto : ['Flor', 'Pluma', 'Reloj', 'Cáliz', 'Tiara'].filter(s => !artifacts.some(a => GOOD_TO_SLOT[a.slotKey] === s)),
      conjuntos,
      bonosActivos,
      sueltas
    }
  };
}

/**
 * Calculate total character stats including weapon, artifacts, and set bonuses
 * @param {Object} params - { characterKey, level, ascension, weapon, artifacts }
 * @returns {Object} Complete atributos object
 */
export function calculateBuildStats({ characterKey, level, ascension, weapon, artifacts }) {
  // 1. Base character stats
  const baseStats = calculateCharacterStats(characterKey, level, ascension);

  // 2. Weapon stats
  let weaponAtk = 0;
  let weaponSubstat = { tipo: '', valor: 0 };
  if (weapon?.nombre) {
    const weaponGoodKey = weapon.key || weapon.nombre; // Fallback
    const weaponStats = calculateWeaponStats(weaponGoodKey, weapon.nivel || level, weapon.ascension || 0);
    weaponAtk = weaponStats.ataqueBase || 0;
    weaponSubstat = weaponStats.subestadistica || { tipo: '', valor: 0 };
  }

  // 3. Aggregate artifact stats
  let artifactStats = {
    hp: 0, hp_: 0, atk: 0, atk_: 0, def: 0, def_: 0,
    eleMas: 0, enerRech_: 0, critRate_: 0, critDMG_: 0, heal_: 0,
    physical_dmg_: 0, pyro_dmg_: 0, hydro_dmg_: 0, electro_dmg_: 0,
    cryo_dmg_: 0, anemo_dmg_: 0, geo_dmg_: 0, dendro_dmg_: 0
  };
  const elementalDmgKeys = ['pyro_dmg_', 'hydro_dmg_', 'electro_dmg_', 'cryo_dmg_', 'anemo_dmg_', 'geo_dmg_', 'dendro_dmg_', 'physical_dmg_'];

  artifacts.forEach(a => {
    // Main stat
    const mainStatKey = a.mainStatKey;
    const mainStatValue = a.mainStatValue ?? calculateArtifactMainStat(mainStatKey, a.level || 0, a.rarity || 5);
    if (mainStatKey in artifactStats) {
      artifactStats[mainStatKey] += mainStatValue;
    }
    // Substats
    (a.substats || []).forEach(s => {
      if (s.key in artifactStats) {
        artifactStats[s.key] += s.value;
      }
    });

  });

  const weaponStatKey = STAT_KEY_BY_LABEL[weaponSubstat.tipo];
  if (weaponStatKey && weaponStatKey in artifactStats) {
    artifactStats[weaponStatKey] += weaponSubstat.valorExacto ?? weaponSubstat.valor;
  }

  const ascensionStat = baseStats.ascensionStat;
  if (ascensionStat?.type && ascensionStat.type in artifactStats) {
    artifactStats[ascensionStat.type] += ascensionStat.value;
  }

  // 4. Set bonuses
  const { bonos: setBonos } = computeSetBonuses(artifacts);
  setBonos.forEach(b => {
    const statKey = Object.keys(GOOD_TO_STAT).find(k => GOOD_TO_STAT[k] === b.tipo) || b.tipo;
    if (statKey in artifactStats) {
      artifactStats[statKey] += b.valor;
    }
  });

  // 5. Compute final attributes
  const hpBase = baseStats.hp;
  const atkBase = baseStats.atk + weaponAtk;
  const defBase = baseStats.def;

  // Flat HP, including the flower main stat, is added after the HP percentage
  // is applied only to character/weapon base HP.
  const hpExtra = Math.round(hpBase * (artifactStats.hp_ / 100) + artifactStats.hp);
  const atkExtra = Math.round(atkBase * (artifactStats.atk_ / 100) + artifactStats.atk + (baseStats.atkExtraOffset || 0));
  const defExtra = Math.round(defBase * (artifactStats.def_ / 100) + artifactStats.def);

  // Crit stats
  const probCrit = 5 + artifactStats.critRate_;
  const danoCrit = 50 + artifactStats.critDMG_;

  // Energy recharge
  const recarga = 100 + artifactStats.enerRech_;

  // Elemental mastery
  const maestria = artifactStats.eleMas + (baseStats.mastery || 0);

  // Healing bonus
  const healingBonus = artifactStats.heal_;

  // Elemental DMG bonuses (from goblet + set bonuses)
  const bonos = [];
  elementalDmgKeys.forEach(key => {
    const total = artifactStats[key];
    if (total > 0) {
      bonos.push({ tipo: GOOD_TO_STAT[key] || key, valor: Math.round(total * 10) / 10 });
    }
  });
  if (healingBonus > 0) {
    bonos.push({ tipo: 'Bono de Curación', valor: Math.round(healingBonus * 10) / 10 });
  }

  return {
    vida: { base: hpBase, extra: hpExtra },
    ataque: { base: atkBase, extra: atkExtra },
    defensa: { base: defBase, extra: defExtra },
    maestria: Math.round(maestria),
    probCrit: Math.round(probCrit * 10) / 10,
    danoCrit: Math.round(danoCrit * 10) / 10,
    recarga: Math.round(recarga * 10) / 10,
    bonos
  };
}

/**
 * Compute derived analysis values
 * @param {Object} attributes - atributos object
 * @returns {Object} { cv, ratio, critExpected }
 */
export function computeDerivedAnalysis(attributes, artifacts = []) {
  const probCrit = attributes.probCrit || 5;
  const danoCrit = attributes.danoCrit || 50;

  const cv = artifacts.reduce((sum, artifact) => {
    return (artifact.substats || []).reduce((total, substat) => {
      if (substat.key === 'critRate_') return total + 2 * n(substat.value);
      if (substat.key === 'critDMG_') return total + n(substat.value);
      return total;
    }, sum);
  }, 0);
  const ratio = probCrit > 0 ? Math.round((danoCrit / probCrit) * 10000) / 10000 : 0;
  const critExpected = Math.round((1 + (probCrit / 100) * (danoCrit / 100)) * 1000000) / 1000000;

  return {
    vida: attributes.vida.base + attributes.vida.extra,
    ataque: attributes.ataque.base + attributes.ataque.extra,
    defensa: attributes.defensa.base + attributes.defensa.extra,
    cv: Math.round(cv * 100) / 100,
    ratio,
    critExpected
  };
}
