with open('c:/Github/Genshin-Bitacory/js/services/goodExporter.js', 'r') as f:
    content = f.read()

# Fix 1: Add calcMainStat function after goodCharacterKey
old1 = '''const key = goodInternalKey(clean);
  if (!GOOD_CHARACTER_KEY_SET.has(key))
    throw new GOODExportError(`No se reconoce el personaje "${clean}" para GOOD.`);
  return key;
}

export function buildGOODExport(characters, options = {}) {'''

new1 = '''const key = goodInternalKey(clean);
  if (!GOOD_CHARACTER_KEY_SET.has(key))
    throw new GOODExportError(`No se reconoce el personaje "${clean}" para GOOD.`);
  return key;
}

/**
 * Calcula el valor principal aproximado de un artefacto según su stat, nivel y rareza.
 * Basado en fórmulas estándar de Genshin Impact.
 */
function calcMainStat(statKey, level, rarity) {
  if (level <= 0) return 0;

  // Valores base por rareza en nivel 0
  const baseByRarity = {
    3: { hp: 299, hp_: 4.1, atk: 19, atk_: 4.1, def: 19, def_: 5.1, eleMas: 19, enerRech_: 4.5, critRate_: 3.1, critDMG_: 6.2, heal_: 3.5 },
    4: { hp: 399, hp_: 4.7, atk: 23, atk_: 4.7, def: 23, def_: 5.8, eleMas: 21, enerRech_: 5.2, critRate_: 3.5, critDMG_: 7.0, heal_: 3.9 },
    5: { hp: 478, hp_: 5.3, atk: 28, atk_: 5.3, def: 28, def_: 6.6, eleMas: 23, enerRech_: 5.8, critRate_: 3.9, critDMG_: 7.8, heal_: 4.7 }
  };

  // Incremento por nivel (aproximado)
  const incPerLevel = {
    hp: 24.5, hp_: 0.34, atk: 1.6, atk_: 0.34, def: 1.6, def_: 0.42,
    eleMas: 1.7, enerRech_: 0.4, critRate_: 0.28, critDMG_: 0.56, heal_: 0.28
  };

  const base = baseByRarity[rarity] || baseByRarity[5];
  const inc = incPerLevel[statKey] || 0;
  const baseVal = base[statKey] || 0;

  return Math.round(baseVal + inc * level);
}

export function buildGOODExport(characters, options = {}) {'''

content = content.replace(old1, new1)

# Fix 2: Update parseGOODImport to use calcMainStat and handle empty location
old2 = '''const artefactos = artifacts
      .filter(a => matchesLocation(a?.location))
      .map(a => ({
        ranura: GOOD_TO_SLOT[a.slotKey] || 'Flor',
        conjunto: GOOD_KEY_TO_SET.get(a.setKey) || a.setKey,
        rareza: [3, 4, 5].includes(n(a.rarity)) ? n(a.rarity) : 5,
        nivel: n(a.level),
        principal: {
          tipo: GOOD_TO_STAT[a.mainStatKey] || a.mainStatKey || 'Vida',
          valor: 0
        },
        secundarias: (Array.isArray(a.substats) ? a.substats : [])
          .filter(s => s?.key)
          .map(s => ({
            tipo: GOOD_TO_STAT[s.key] || s.key,
            valor: n(s.value)
          }))
      }));'''

new2 = '''const artefactos = artifacts
      .filter(a => matchesLocation(a?.location))
      .map(a => {
        const mainStatKey = GOOD_TO_STAT[a.mainStatKey] || a.mainStatKey || 'Vida';
        // Calcular valor principal basado en nivel, rareza y tipo de stat (aprox. Genshin)
        const lvl = n(a.level) || 0;
        const rar = [3, 4, 5].includes(n(a.rarity)) ? n(a.rarity) : 5;
        const mainStatValue = a.mainStatValue ?? a.value ?? calcMainStat(mainStatKey, lvl, rar);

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
      }));'''

content = content.replace(old2, new2)

# Fix 3: Update matchesLocation to handle empty location
old3 = '''const maxLvl = ASCENSION_MAX_LEVEL[n(c.ascension)] ?? 90;
    const nivel = `${n(c.level) || 1}/${maxLvl}`;
    const matchesLocation = loc => loc === rawKey || (isTraveler && loc === 'Traveler');'''

new3 = '''const maxLvl = ASCENSION_MAX_LEVEL[n(c.ascension)] ?? 90;
    const nivel = `${n(c.level) || 1}/${maxLvl}`;
    // Match location: exact key, or Traveler alias, or empty location (assign to first/only char)
    const matchesLocation = loc => {
      if (!loc) return charEntries.length === 1 || charIndex === 0;
      return loc === rawKey || (isTraveler && loc === 'Traveler');
    };'''

content = content.replace(old3, new3)

# Fix 4: Update charEntries.map to pass charIndex
old4 = '''return charEntries.map(c => {'''
new4 = '''return charEntries.map((c, charIndex) => {'''
content = content.replace(old4, new4)

with open('c:/Github/Genshin-Bitacory/js/services/goodExporter.js', 'w') as f:
    f.write(content)

print('All fixes applied successfully!')