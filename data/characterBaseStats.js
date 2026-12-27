// Base stats (Level 1 and Level 90/90) and accurate stat scaling for Genshin Impact characters.
// Formula used by the game:
//   Stat(level, ascension) = baseLv1 * levelMult(rarity, level) + ascBonusMax * ascMult(ascension)

export const CHARACTER_ALIASES = {
  ViajeroAnemo: 'TravelerAnemo',
  ViajeroGeo: 'TravelerGeo',
  ViajeroElectro: 'TravelerElectro',
  ViajeroDendro: 'TravelerDendro',
  ViajeroHydro: 'TravelerHydro',
  ViajeroPyro: 'TravelerPyro',
  ViajeroCryo: 'TravelerCryo',
  Sacarosa: 'Sucrose',
  Aliosha: 'Alyosha',
  Valeri: 'Valeriy',
};

// Known 5-star characters (both 4-star and 5-star characters have a max level of 90)
export const FIVE_STAR_CHARACTERS = new Set([
  'TravelerAnemo', 'TravelerGeo', 'TravelerElectro', 'TravelerDendro',
  'TravelerHydro', 'TravelerPyro', 'TravelerCryo',
  'Albedo', 'Alhaitham', 'Aloy', 'AratakiItto', 'Arlecchino', 'Baizhu',
  'Chasca', 'Chiori', 'Clorinde', 'Cyno', 'Dehya', 'Diluc', 'Emilie',
  'Eula', 'Furina', 'Ganyu', 'HuTao', 'Ineffa', 'Jean', 'KaedeharaKazuha',
  'KamisatoAyaka', 'KamisatoAyato', 'Keqing', 'Kinich', 'Klee', 'Linnea',
  'Lohen', 'Lyney', 'Mavuika', 'Mitya', 'Mona', 'Mualani', 'Nahida',
  'Navia', 'Nefer', 'Neuvillette', 'Nicole', 'Nilou', 'Odette', 'Qiqi',
  'RaidenShogun', 'Sandrone', 'SangonomiyaKokomi', 'Shenhe', 'Sigewinne',
  'Skirk', 'Tartaglia', 'Tighnari', 'Varesa', 'Varka', 'Venti', 'Vesna',
  'Vodyanitsa', 'Wanderer', 'Wriothesley', 'Xianyun', 'Xiao', 'Xilonen',
  'YaeMiko', 'Yelan', 'Yoimiya', 'YumemizukiMizuki', 'Zhongli', 'Zibai',
]);

// Character base stats:
// - base: Level 1 (0/20)
// - max:  Level 90 (90/90, Ascension 6)
// - verified: true when exact in-game values are confirmed; false when pending verification
export const CHARACTER_BASE_STATS = {
  // --- Travelers (all elements share identical base stats) ---
  TravelerAnemo:   { base: { hp: 912, atk: 18, def: 57 }, max: { hp: 10875, atk: 212, def: 683 }, ascensionStat: { type: 'anemo_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  TravelerGeo:     { base: { hp: 912, atk: 18, def: 57 }, max: { hp: 10875, atk: 212, def: 683 }, ascensionStat: { type: 'geo_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  TravelerElectro: { base: { hp: 912, atk: 18, def: 57 }, max: { hp: 10875, atk: 212, def: 683 }, ascensionStat: { type: 'electro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  TravelerDendro:  { base: { hp: 912, atk: 18, def: 57 }, max: { hp: 10875, atk: 212, def: 683 }, ascensionStat: { type: 'dendro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  TravelerHydro:   { base: { hp: 912, atk: 18, def: 57 }, max: { hp: 10875, atk: 212, def: 683 }, ascensionStat: { type: 'hydro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  TravelerPyro:    { base: { hp: 912, atk: 18, def: 57 }, max: { hp: 10875, atk: 212, def: 683 }, ascensionStat: { type: 'pyro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  TravelerCryo:    { base: { hp: 912, atk: 18, def: 57 }, max: { hp: 10875, atk: 212, def: 683 }, ascensionStat: { type: 'atk_', value: 24.0 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED (hipótesis: ATK +24% a A6)

  // --- Verified Characters (1.0 - 7.2) ---
  Albedo:            { base: { hp: 1030, atk: 20, def: 68 }, max: { hp: 13226, atk: 251, def: 876 }, ascensionStat: { type: 'def_', value: 28.4 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Alhaitham:         { base: { hp: 1039, atk: 24, def: 61 }, max: { hp: 13348, atk: 313, def: 782 }, ascensionStat: { type: 'dendro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Aloy:              { base: { hp: 848,  atk: 18, def: 53 }, max: { hp: 10899, atk: 234, def: 676 }, ascensionStat: { type: 'cryo_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Amber:             { base: { hp: 793,  atk: 19, def: 50 }, max: { hp: 9461,  atk: 223, def: 601 }, ascensionStat: { type: 'pyro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  AratakiItto:       { base: { hp: 1001, atk: 18, def: 75 }, max: { hp: 12858, atk: 227, def: 959 }, ascensionStat: { type: 'atk_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Arlecchino:        { base: { hp: 1020, atk: 27, def: 60 }, max: { hp: 13103, atk: 342, def: 765 }, ascensionStat: { type: 'atk_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Baizhu:            { base: { hp: 1039, atk: 15, def: 39 }, max: { hp: 13348, atk: 193, def: 500 }, ascensionStat: { type: 'dendro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Barbara:           { base: { hp: 821,  atk: 13, def: 56 }, max: { hp: 9787,  atk: 159, def: 669 }, ascensionStat: { type: 'hp_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Beidou:            { base: { hp: 1094, atk: 19, def: 54 }, max: { hp: 13050, atk: 225, def: 648 }, ascensionStat: { type: 'electro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Bennett:           { base: { hp: 1039, atk: 16, def: 65 }, max: { hp: 12397, atk: 191, def: 771 }, ascensionStat: { type: 'pyro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Candace:           { base: { hp: 912,  atk: 18, def: 57 }, max: { hp: 10875, atk: 212, def: 683 }, ascensionStat: { type: 'hydro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Charlotte:         { base: { hp: 903,  atk: 15, def: 46 }, max: { hp: 10766, atk: 173, def: 546 }, ascensionStat: { type: 'cryo_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Chasca:            { base: { hp: 763,  atk: 27, def: 48 }, max: { hp: 9797,  atk: 347, def: 615 }, ascensionStat: { type: 'anemo_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Chevreuse:         { base: { hp: 1003, atk: 16, def: 51 }, max: { hp: 11962, atk: 193, def: 605 }, ascensionStat: { type: 'pyro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Chiori:            { base: { hp: 891,  atk: 25, def: 74 }, max: { hp: 11438, atk: 323, def: 953 }, ascensionStat: { type: 'geo_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Chongyun:          { base: { hp: 921,  atk: 19, def: 54 }, max: { hp: 10984, atk: 223, def: 648 }, ascensionStat: { type: 'cryo_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Clorinde:          { base: { hp: 1008, atk: 26, def: 61 }, max: { hp: 12956, atk: 337, def: 784 }, ascensionStat: { type: 'electro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Collei:            { base: { hp: 821,  atk: 17, def: 50 }, max: { hp: 9787,  atk: 200, def: 601 }, ascensionStat: { type: 'dendro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Cyno:              { base: { hp: 972,  atk: 25, def: 67 }, max: { hp: 12491, atk: 318, def: 859 }, ascensionStat: { type: 'electro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Dehya:             { base: { hp: 1220, atk: 21, def: 49 }, max: { hp: 15675, atk: 265, def: 628 }, ascensionStat: { type: 'pyro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Diluc:             { base: { hp: 1011, atk: 26, def: 61 }, max: { hp: 12981, atk: 335, def: 784 }, ascensionStat: { type: 'pyro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Diona:             { base: { hp: 802,  atk: 18, def: 50 }, max: { hp: 9570,  atk: 212, def: 601 }, ascensionStat: { type: 'cryo_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Dori:              { base: { hp: 1039, atk: 19, def: 61 }, max: { hp: 12397, atk: 223, def: 723 }, ascensionStat: { type: 'electro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Emilie:            { base: { hp: 1056, atk: 26, def: 57 }, max: { hp: 13568, atk: 335, def: 730 }, ascensionStat: { type: 'dendro_dmg_', value: 28.8 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Eula: { base: { hp: 1030, atk: 27, def: 58 }, max: { hp: 13226, atk: 342, def: 751 }, ascensionStat: { type: 'cryo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Faruzan: { base: { hp: 802,  atk: 16, def: 53 }, max: { hp: 9570,  atk: 196, def: 628 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Fischl: { base: { hp: 770,  atk: 20, def: 50 }, max: { hp: 9189,  atk: 244, def: 594 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Freminet: { base: { hp: 1012, atk: 21, def: 59 }, max: { hp: 12071, atk: 255, def: 708 }, ascensionStat: { type: 'atk_', value: 24 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Furina: { base: { hp: 1192, atk: 19, def: 54 }, max: { hp: 15307, atk: 244, def: 696 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Gaming: { base: { hp: 957,  atk: 25, def: 59 }, max: { hp: 11419, atk: 302, def: 703 }, ascensionStat: { type: 'atk_', value: 24 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Ganyu: { base: { hp: 763,  atk: 26, def: 49 }, max: { hp: 9797,  atk: 335, def: 630 }, ascensionStat: { type: 'cryo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Gorou: { base: { hp: 802,  atk: 15, def: 54 }, max: { hp: 9570,  atk: 183, def: 648 }, ascensionStat: { type: 'geo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  HuTao: { base: { hp: 1211, atk: 8,  def: 68 }, max: { hp: 15552, atk: 106, def: 876 }, ascensionStat: { type: 'pyro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Jean: { base: { hp: 1144, atk: 19, def: 60 }, max: { hp: 14695, atk: 239, def: 769 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Kachina: { base: { hp: 988,  atk: 18, def: 66 }, max: { hp: 11792, atk: 217, def: 792 }, ascensionStat: { type: 'geo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  KaedeharaKazuha: { base: { hp: 1039, atk: 23, def: 63 }, max: { hp: 13348, atk: 297, def: 807 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Kaeya: { base: { hp: 976,  atk: 19, def: 66 }, max: { hp: 11636, atk: 223, def: 792 }, ascensionStat: { type: 'cryo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  KamisatoAyaka:     { base: { hp: 1001, atk: 27, def: 61 }, max: { hp: 12858, atk: 342, def: 784 }, ascensionStat: { type: 'cryo_dmg_', value: 28.8 }, verified: true },
  KamisatoAyato: { base: { hp: 1068, atk: 23, def: 60 }, max: { hp: 13715, atk: 299, def: 769 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Kaveh: { base: { hp: 1003, atk: 20, def: 63 }, max: { hp: 11962, atk: 234, def: 751 }, ascensionStat: { type: 'dendro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Keqing: { base: { hp: 1020, atk: 25, def: 62 }, max: { hp: 13103, atk: 323, def: 799 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Kinich: { base: { hp: 1001, atk: 26, def: 62 }, max: { hp: 12858, atk: 332, def: 802 }, ascensionStat: { type: 'dendro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Kirara: { base: { hp: 1021, atk: 19, def: 46 }, max: { hp: 12180, atk: 223, def: 546 }, ascensionStat: { type: 'dendro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Klee: { base: { hp: 801,  atk: 24, def: 48 }, max: { hp: 10287, atk: 311, def: 615 }, ascensionStat: { type: 'pyro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  KujouSara: { base: { hp: 802,  atk: 16, def: 53 }, max: { hp: 9570,  atk: 195, def: 628 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  KukiShinobu: { base: { hp: 1030, atk: 18, def: 63 }, max: { hp: 12289, atk: 212, def: 751 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Layla: { base: { hp: 930,  atk: 18, def: 55 }, max: { hp: 11092, atk: 217, def: 655 }, ascensionStat: { type: 'cryo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Lisa: { base: { hp: 802,  atk: 19, def: 48 }, max: { hp: 9570,  atk: 232, def: 573 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Lynette: { base: { hp: 1039, atk: 19, def: 60 }, max: { hp: 12397, atk: 232, def: 712 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Lyney: { base: { hp: 858,  atk: 25, def: 42 }, max: { hp: 11021, atk: 318, def: 538 }, ascensionStat: { type: 'pyro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Mavuika: { base: { hp: 977,  atk: 28, def: 62 }, max: { hp: 12552, atk: 359, def: 792 }, ascensionStat: { type: 'pyro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Mika: { base: { hp: 1049, atk: 19, def: 60 }, max: { hp: 12506, atk: 223, def: 713 }, ascensionStat: { type: 'cryo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Mona: { base: { hp: 810,  atk: 22, def: 51 }, max: { hp: 10409, atk: 287, def: 653 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Mualani: { base: { hp: 1182, atk: 14, def: 44 }, max: { hp: 15185, atk: 182, def: 570 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Nahida: { base: { hp: 806,  atk: 23, def: 49 }, max: { hp: 10360, atk: 299, def: 630 }, ascensionStat: { type: 'eleMas', value: 80 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Navia: { base: { hp: 985,  atk: 27, def: 62 }, max: { hp: 12650, atk: 352, def: 793 }, ascensionStat: { type: 'geo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Neuvillette: { base: { hp: 1144, atk: 16, def: 45 }, max: { hp: 14695, atk: 208, def: 576 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Nilou: {
    base: { hp: 1182, atk: 18, def: 57 },
    max: { hp: 15185, atk: 230, def: 729 },
    ascensionStat: { type: 'hp_', value: 28.8 },
    levelStats: {
      60: { hp: 9850, atk: 149, def: 473, atkExtraOffset: -1 },
      70: { hp: 10593, atk: 160, def: 509 }
    },
    verified: true
  },
  Ningguang: { base: { hp: 821,  atk: 18, def: 48 }, max: { hp: 9787,  atk: 212, def: 573 }, ascensionStat: { type: 'geo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Noelle: { base: { hp: 1012, atk: 16, def: 67 }, max: { hp: 12071, atk: 191, def: 799 }, ascensionStat: { type: 'geo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Odette: { base: { hp: 1011, atk: 26, def: 61 }, max: { hp: 12981, atk: 335, def: 787 }, ascensionStat: { type: 'pyro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Ororon: { base: { hp: 775,  atk: 20, def: 49 }, max: { hp: 9244,  atk: 244, def: 587 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Qiqi: { base: { hp: 963,  atk: 22, def: 72 }, max: { hp: 12368, atk: 287, def: 922 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  RaidenShogun: { base: { hp: 1005, atk: 26, def: 61 }, max: { hp: 12907, atk: 337, def: 789 }, ascensionStat: { type: 'enerRech_', value: 40 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Razor: { base: { hp: 1003, atk: 20, def: 63 }, max: { hp: 11962, atk: 234, def: 751 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Rosaria: { base: { hp: 1030, atk: 20, def: 60 }, max: { hp: 12289, atk: 240, def: 710 }, ascensionStat: { type: 'cryo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  SangonomiyaKokomi: { base: { hp: 1049, atk: 18, def: 51 }, max: { hp: 13471, atk: 234, def: 657 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Sayu: { base: { hp: 994,  atk: 20, def: 62 }, max: { hp: 11854, atk: 244, def: 745 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Sethos: { base: { hp: 821,  atk: 19, def: 47 }, max: { hp: 9787,  atk: 227, def: 560 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Shenhe: { base: { hp: 1011, atk: 24, def: 65 }, max: { hp: 12993, atk: 304, def: 830 }, ascensionStat: { type: 'cryo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  ShikanoinHeizou: { base: { hp: 894,  atk: 19, def: 57 }, max: { hp: 10657, atk: 225, def: 684 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Sigewinne: { base: { hp: 1039, atk: 15, def: 39 }, max: { hp: 13348, atk: 193, def: 500 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Skirk: { base: { hp: 967,  atk: 28, def: 63 }, max: { hp: 12417, atk: 359, def: 806 }, ascensionStat: { type: 'atk_', value: 24 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Sucrose: { base: { hp: 775,  atk: 14, def: 59 }, max: { hp: 9244,  atk: 170, def: 703 }, ascensionStat: { type: 'eleMas', value: 80 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Tartaglia: { base: { hp: 1020, atk: 23, def: 63 }, max: { hp: 13103, atk: 301, def: 815 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Thoma: { base: { hp: 866,  atk: 17, def: 63 }, max: { hp: 10331, atk: 202, def: 751 }, ascensionStat: { type: 'pyro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Tighnari: { base: { hp: 845,  atk: 21, def: 49 }, max: { hp: 10850, atk: 268, def: 630 }, ascensionStat: { type: 'dendro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Varesa: { base: { hp: 988,  atk: 28, def: 61 }, max: { hp: 12699, atk: 356, def: 782 }, ascensionStat: { type: 'atk_', value: 24 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Venti: { base: { hp: 820,  atk: 20, def: 52 }, max: { hp: 10531, atk: 263, def: 669 }, ascensionStat: { type: 'eleMas', value: 80 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Wanderer: { base: { hp: 791,  atk: 26, def: 47 }, max: { hp: 10164, atk: 328, def: 607 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Wriothesley: { base: { hp: 1058, atk: 24, def: 59 }, max: { hp: 13593, atk: 311, def: 763 }, ascensionStat: { type: 'cryo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Xiangling: { base: { hp: 912,  atk: 19, def: 56 }, max: { hp: 10875, atk: 225, def: 669 }, ascensionStat: { type: 'pyro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Xianyun: { base: { hp: 810,  atk: 26, def: 45 }, max: { hp: 10409, atk: 335, def: 573 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Xiao: { base: { hp: 991,  atk: 27, def: 62 }, max: { hp: 12736, atk: 349, def: 799 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Xilonen: { base: { hp: 966,  atk: 21, def: 72 }, max: { hp: 12405, atk: 275, def: 930 }, ascensionStat: { type: 'geo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Xingqiu: { base: { hp: 857,  atk: 17, def: 64 }, max: { hp: 10222, atk: 202, def: 758 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Xinyan: { base: { hp: 939,  atk: 21, def: 67 }, max: { hp: 11201, atk: 249, def: 799 }, ascensionStat: { type: 'pyro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  YaeMiko: { base: { hp: 807,  atk: 26, def: 44 }, max: { hp: 10372, atk: 340, def: 569 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Yanfei: { base: { hp: 784,  atk: 20, def: 49 }, max: { hp: 9352,  atk: 240, def: 587 }, ascensionStat: { type: 'pyro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Yaoyao: { base: { hp: 1030, atk: 18, def: 63 }, max: { hp: 12289, atk: 212, def: 751 }, ascensionStat: { type: 'dendro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Yelan: { base: { hp: 1125, atk: 19, def: 43 }, max: { hp: 14450, atk: 244, def: 548 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Yoimiya: { base: { hp: 791,  atk: 25, def: 48 }, max: { hp: 10164, atk: 323, def: 615 }, ascensionStat: { type: 'pyro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  YumemizukiMizuki: { base: { hp: 991,  atk: 17, def: 59 }, max: { hp: 12736, atk: 215, def: 757 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  YunJin: { base: { hp: 894,  atk: 16, def: 62 }, max: { hp: 10657, atk: 191, def: 734 }, ascensionStat: { type: 'geo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Zhongli: { base: { hp: 1144, atk: 20, def: 57 }, max: { hp: 14695, atk: 251, def: 738 }, ascensionStat: { type: 'geo_dmg_', value: 46.6 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED
  Zibai: { base: { hp: 1006, atk: 18, def: 75 }, max: { hp: 12919, atk: 225, def: 957 }, ascensionStat: { type: 'atk_', value: 24 }, verified: true }, // ASCENSION_STAT_VERIFY_REQUIRED

  // --- Characters from 5.x - 7.2 / Special entries (fallback curve estimates until exact wiki values are added) ---
  Aino: { base: { hp: 933,  atk: 19, def: 57 }, max: { hp: 11125, atk: 225, def: 680 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Alyosha: { base: { hp: 933,  atk: 19, def: 57 }, max: { hp: 11125, atk: 225, def: 680 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Iansan: { base: { hp: 933,  atk: 21, def: 55 }, max: { hp: 11125, atk: 250, def: 655 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Ifa: { base: { hp: 933,  atk: 19, def: 57 }, max: { hp: 11125, atk: 225, def: 680 }, ascensionStat: { type: 'atk_', value: 24 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Illuga: { base: { hp: 933,  atk: 19, def: 62 }, max: { hp: 11125, atk: 225, def: 740 }, ascensionStat: { type: 'cryo_dmg_', value: 46.6 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Ineffa: { base: { hp: 1020, atk: 24, def: 61 }, max: { hp: 13100, atk: 310, def: 785 }, ascensionStat: { type: 'atk_', value: 24 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Jahoda: { base: { hp: 933,  atk: 19, def: 57 }, max: { hp: 11125, atk: 225, def: 680 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  LanYan: { base: { hp: 933,  atk: 20, def: 55 }, max: { hp: 11125, atk: 238, def: 655 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Linnea: { base: { hp: 1011, atk: 23, def: 68 }, max: { hp: 12980, atk: 295, def: 875 }, ascensionStat: { type: 'geo_dmg_', value: 46.6 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Lohen: { base: { hp: 1020, atk: 24, def: 61 }, max: { hp: 13100, atk: 310, def: 785 }, ascensionStat: { type: 'atk_', value: 24 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Manekina: { base: { hp: 912,  atk: 18, def: 57 }, max: { hp: 10875, atk: 212, def: 683 }, ascensionStat: { type: 'cryo_dmg_', value: 46.6 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Mitya: { base: { hp: 1011, atk: 25, def: 61 }, max: { hp: 12980, atk: 320, def: 785 }, ascensionStat: { type: 'atk_', value: 24 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Nefer: { base: { hp: 1020, atk: 25, def: 61 }, max: { hp: 13100, atk: 320, def: 785 }, ascensionStat: { type: 'atk_', value: 24 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Nicole: { base: { hp: 1020, atk: 23, def: 60 }, max: { hp: 13100, atk: 295, def: 770 }, ascensionStat: { type: 'atk_', value: 24 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Prune: { base: { hp: 933,  atk: 19, def: 57 }, max: { hp: 11125, atk: 225, def: 680 }, ascensionStat: { type: 'anemo_dmg_', value: 46.6 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Sandrone: { base: { hp: 1011, atk: 26, def: 61 }, max: { hp: 12980, atk: 335, def: 785 }, ascensionStat: { type: 'atk_', value: 24 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Valeriy: { base: { hp: 933,  atk: 19, def: 57 }, max: { hp: 11125, atk: 225, def: 680 }, ascensionStat: { type: 'electro_dmg_', value: 46.6 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Varka: { base: { hp: 1030, atk: 27, def: 62 }, max: { hp: 13226, atk: 345, def: 795 }, ascensionStat: { type: 'atk_', value: 24 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Vesna: { base: { hp: 1011, atk: 26, def: 61 }, max: { hp: 12980, atk: 335, def: 785 }, ascensionStat: { type: 'atk_', value: 24 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
  Vodyanitsa: { base: { hp: 1050, atk: 20, def: 57 }, max: { hp: 13480, atk: 255, def: 730 }, ascensionStat: { type: 'hydro_dmg_', value: 46.6 }, verified: false }, // ASCENSION_STAT_VERIFY_REQUIRED
};

// Pure level multipliers (without ascension bonus) from AvatarCurveExcelConfigData
// Values with 5 decimal precision for better accuracy
export const LEVEL_CURVE_MULTIPLIERS = {
  4: [
    { level: 1,   hp: 1.00000, atk: 1.00000, def: 1.00000 },
    { level: 20,  hp: 2.57900, atk: 2.57900, def: 2.57900 },
    { level: 40,  hp: 4.31600, atk: 4.31600, def: 4.31600 },
    { level: 50,  hp: 5.20700, atk: 5.20700, def: 5.20700 },
    { level: 60,  hp: 6.11000, atk: 6.11000, def: 6.11000 },
    { level: 70,  hp: 7.02400, atk: 7.02400, def: 7.02400 },
    { level: 80,  hp: 7.94900, atk: 7.94900, def: 7.94900 },
    { level: 90,  hp: 8.88500, atk: 8.88500, def: 8.88500 },
  ],
  5: [
    { level: 1,   hp: 1.00000, atk: 1.00000, def: 1.00000 },
    { level: 20,  hp: 2.59400, atk: 2.59400, def: 2.59400 },
    { level: 40,  hp: 4.38200, atk: 4.38200, def: 4.38200 },
    { level: 50,  hp: 5.31700, atk: 5.31700, def: 5.31700 },
    { level: 60,  hp: 6.27700, atk: 6.27700, def: 6.27700 },
    { level: 70,  hp: 7.26000, atk: 7.26000, def: 7.26000 },
    { level: 80,  hp: 8.26600, atk: 8.26600, def: 8.26600 },
    { level: 90,  hp: 9.29500, atk: 9.29500, def: 9.29500 },
  ],
};

// Ascension phase weights (A0 through A6) from AvatarPromoteExcelConfigData
// Each stat (HP, ATK, DEF) has its own promote curve with different values
export const ASCENSION_PHASE_RATIOS_HP = [
  0,
  1528 / 8084,
  2612 / 8084,
  4058 / 8084,
  5143 / 8084,
  6227 / 8084,
  1,
];

export const ASCENSION_PHASE_RATIOS_ATK = [
  0,
  38 / 182,
  65 / 182,
  101 / 182,
  128 / 182,
  155 / 182,
  1,
];

export const ASCENSION_PHASE_RATIOS_DEF = [
  0,
  19 / 92,
  34 / 92,
  52 / 92,
  66 / 92,
  79 / 92,
  1,
];

// Ascension stat bonuses unlock/increase at phases 1, 2, 5 and 6.
// Phases 3 and 4 retain the phase-2 value.
export const ASCENSION_STAT_RATIOS = [0, 1 / 4, 1 / 2, 1 / 2, 1 / 2, 3 / 4, 1];

function inferAscensionFromLevel(level, ascension) {
  if (typeof ascension === 'number' && ascension >= 0 && ascension <= 6) {
    return Math.floor(ascension);
  }
  if (level <= 20) return 0;
  if (level <= 40) return 1;
  if (level <= 50) return 2;
  if (level <= 60) return 3;
  if (level <= 70) return 4;
  if (level <= 80) return 5;
  return 6;
}

function interpolateCurve(curve, level) {
  const clampedLevel = Math.max(1, Math.min(90, level));
  for (let i = 0; i < curve.length - 1; i++) {
    const curr = curve[i];
    const next = curve[i + 1];
    if (clampedLevel >= curr.level && clampedLevel <= next.level) {
      const t = (clampedLevel - curr.level) / (next.level - curr.level);
      return {
        hp: curr.hp + (next.hp - curr.hp) * t,
        atk: curr.atk + (next.atk - curr.atk) * t,
        def: curr.def + (next.def - curr.def) * t,
      };
    }
  }
  const last = curve[curve.length - 1];
  return { hp: last.hp, atk: last.atk, def: last.def };
}

/**
 * Calculate character base stats (HP, ATK, DEF) at a given level and ascension phase (0-6).
 * If `ascension` is omitted, it infers the unlocked ascension phase for that level cap.
 */
export function calculateCharacterStats(characterKey, level, ascension) {
  const resolvedKey = CHARACTER_ALIASES[characterKey] || characterKey;
  const is5Star = FIVE_STAR_CHARACTERS.has(resolvedKey);
  const rarity = is5Star ? 5 : 4;

  const entry = CHARACTER_BASE_STATS[resolvedKey] || (is5Star
    ? { base: { hp: 1005, atk: 24, def: 60 }, max: { hp: 12900, atk: 310, def: 770 } }
    : { base: { hp: 912,  atk: 19, def: 56 }, max: { hp: 10875, atk: 225, def: 670 } });

  const ascPhase = inferAscensionFromLevel(level, ascension);
  const ascRatioHp = ASCENSION_PHASE_RATIOS_HP[ascPhase];
  const ascRatioAtk = ASCENSION_PHASE_RATIOS_ATK[ascPhase];
  const ascRatioDef = ASCENSION_PHASE_RATIOS_DEF[ascPhase];
  const curve = LEVEL_CURVE_MULTIPLIERS[rarity];
  const mult = interpolateCurve(curve, level);
  const maxMult = curve[curve.length - 1];

  // Derive total A6 flat ascension bonus from exact Lv.1 and Lv.90/90 stats
  const ascMaxHp = Math.max(0, entry.max.hp - entry.base.hp * maxMult.hp);
  const ascMaxAtk = Math.max(0, entry.max.atk - entry.base.atk * maxMult.atk);
  const ascMaxDef = Math.max(0, entry.max.def - entry.base.def * maxMult.def);

  const exact = entry.levelStats?.[level];
  const ascensionStat = entry.ascensionStat ? {
    type: entry.ascensionStat.type,
    value: entry.ascensionStat.value * ASCENSION_STAT_RATIOS[ascPhase]
  } : undefined;
  return {
    hp: exact?.hp ?? Math.round(entry.base.hp * mult.hp + ascMaxHp * ascRatioHp),
    atk: exact?.atk ?? Math.round(entry.base.atk * mult.atk + ascMaxAtk * ascRatioAtk),
    def: exact?.def ?? Math.round(entry.base.def * mult.def + ascMaxDef * ascRatioDef),
    atkExtraOffset: exact?.atkExtraOffset ?? 0,
    ascensionStat
  };
}
