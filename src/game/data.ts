import type {
  Building,
  GearItem,
  LootItemInfo,
  MonsterTemplate,
  Npc,
  QuestDef,
  SkillDef,
  SkillSlot
} from './types';

export const SKILL_CONFIG: Record<SkillSlot, SkillDef> = {
  1: {
    slot: 1,
    name: 'Tebasan Angin',
    reqLevel: 10,
    mpCost: 12,
    cooldown: 2.5,
    icon: '🌪️',
    desc: 'Gelombang angin menembus musuh (Terbuka Lv.10)'
  },
  2: {
    slot: 2,
    name: 'Perisai Ksatria',
    reqLevel: 25,
    mpCost: 22,
    cooldown: 9.0,
    icon: '🛡️',
    desc: 'Aktifkan Shield pelindung menyerap damage selama 6 detik (Terbuka Lv.25)'
  },
  3: {
    slot: 3,
    name: 'Amukan Badai AoE',
    reqLevel: 40,
    mpCost: 35,
    cooldown: 8.0,
    icon: '⚡',
    desc: 'Badai AoE berkelanjutan selama 1,5 detik di sekitar Ksatria (Terbuka Lv.40)'
  }
};

export const WORLD_SIZE = 2200;

export const TOWN_BOUNDS = {
  minX: 640,
  maxX: 1560,
  minY: 640,
  maxY: 1560
};

export const BOSS_ALTAR = {
  x: 340,
  y: 340,
  radius: 115
};

export const SHOP_GEAR: GearItem[] = [
  {
    id: 'sword_100',
    name: 'Pedang Besi Tempa',
    type: 'weapon',
    tier: 1,
    price: 100,
    dmgBonus: 12,
    armorBonus: 0,
    icon: '🗡️',
    desc: 'Tier I: +12 Attack Power'
  },
  {
    id: 'shield_300',
    name: 'Perisai Baja Ksatria',
    type: 'shield',
    tier: 1,
    price: 240,
    dmgBonus: 3,
    armorBonus: 10,
    icon: '🛡️',
    desc: 'Tier I: +10 Armor & +3 Attack'
  },
  {
    id: 'armor_500',
    name: 'Armor Zirah Kerajaan',
    type: 'armor',
    tier: 1,
    price: 420,
    dmgBonus: 5,
    armorBonus: 18,
    icon: '🦺',
    desc: 'Tier I: +18 Armor & +5 Attack'
  },
  {
    id: 'potion_hp',
    name: 'Ramuan Darah',
    type: 'consumable',
    price: 40,
    dmgBonus: 0,
    armorBonus: 0,
    healHp: 85,
    icon: '🧪',
    desc: 'Pulihkan +85 HP seketika (Q / Tas)'
  },
  {
    id: 'potion_mp',
    name: 'Ramuan Mana',
    type: 'consumable',
    price: 35,
    dmgBonus: 0,
    armorBonus: 0,
    healMp: 45,
    icon: '⚗️',
    desc: 'Pulihkan +45 MP seketika (pakai dari Tas)'
  },
  {
    id: 'sword_650',
    name: 'Pedang Naga Eldoria',
    type: 'weapon',
    tier: 2,
    price: 620,
    dmgBonus: 28,
    armorBonus: 0,
    icon: '⚔️',
    desc: 'Tier II: +28 Attack Power'
  },
  {
    id: 'shield_800',
    name: 'Perisai Aegis Suci',
    type: 'shield',
    tier: 2,
    price: 780,
    dmgBonus: 8,
    armorBonus: 22,
    icon: '🔰',
    desc: 'Tier II: +22 Armor & +8 Attack'
  },
  {
    id: 'armor_1200',
    name: 'Zirah Ksatria Emas',
    type: 'armor',
    tier: 2,
    price: 1050,
    dmgBonus: 12,
    armorBonus: 34,
    icon: '👑',
    desc: 'Tier II: +34 Armor & +12 Attack'
  }
];

export const LOOT_ITEMS: Record<string, LootItemInfo> = {
  slime_gel: {
    id: 'slime_gel',
    name: 'Gel Slime',
    type: 'material',
    sellPrice: 12,
    icon: '💧',
    desc: 'Bahan ramuan dari Slime.'
  },
  goblin_fang: {
    id: 'goblin_fang',
    name: 'Taring Goblin',
    type: 'material',
    sellPrice: 25,
    icon: '🦷',
    desc: 'Taring tajam milik Goblin.'
  },
  wolf_pelt: {
    id: 'wolf_pelt',
    name: 'Kulit Serigala',
    type: 'material',
    sellPrice: 45,
    icon: '🐺',
    desc: 'Bulu tebal serigala malam.'
  },
  golem_core: {
    id: 'golem_core',
    name: 'Inti Kristal Golem',
    type: 'material',
    sellPrice: 90,
    icon: '💎',
    desc: 'Batu energi murni Golem.'
  },
  boss_crown: {
    id: 'boss_crown',
    name: 'Mahkota Raja Golem',
    type: 'material',
    sellPrice: 350,
    icon: '👑',
    desc: 'Trofi langka dari Boss Raja Golem.'
  },
  potion_hp: {
    id: 'potion_hp',
    name: 'Ramuan Darah',
    type: 'consumable',
    sellPrice: 18,
    healHp: 85,
    icon: '🧪',
    desc: 'Pulihkan +85 HP saat dipakai.'
  },
  potion_mp: {
    id: 'potion_mp',
    name: 'Ramuan Mana',
    type: 'consumable',
    sellPrice: 15,
    healMp: 45,
    icon: '⚗️',
    desc: 'Pulihkan +45 MP saat dipakai.'
  },
  ring_power: {
    id: 'ring_power',
    name: 'Cincin Kekuatan',
    type: 'ring',
    sellPrice: 180,
    dmgBonus: 18,
    armorBonus: 0,
    icon: '💍',
    desc: 'Artefak Langka: +18 DAMAGE!'
  },
  ring_guardian: {
    id: 'ring_guardian',
    name: 'Cincin Pelindung',
    type: 'ring',
    sellPrice: 180,
    dmgBonus: 0,
    armorBonus: 16,
    icon: '🧿',
    desc: 'Artefak Langka: +16 ARMOR!'
  },
  ring_dragon: {
    id: 'ring_dragon',
    name: 'Cincin Naga Legendaris',
    type: 'ring',
    sellPrice: 400,
    dmgBonus: 32,
    armorBonus: 22,
    icon: '🔥',
    desc: 'Artefak Boss: +32 DMG & +22 ARMOR!'
  }
};

export const BUILDINGS: Building[] = [
  {
    id: 'shop_weapon',
    type: 'weapon_shop',
    label: 'TOKO SENJATA',
    x: 1260,
    y: 740,
    w: 150,
    h: 105,
    roofColor: '#b91c1c',
    roofTrim: '#7f1d1d',
    wallColor: '#e2e8f0',
    doorX: 1335,
    doorY: 845,
    icon: '⚔️'
  },
  {
    id: 'shop_sell',
    type: 'sell_shop',
    label: 'TOKO PENGEPUL',
    x: 730,
    y: 1280,
    w: 150,
    h: 105,
    roofColor: '#047857',
    roofTrim: '#064e3b',
    wallColor: '#fef3c7',
    doorX: 805,
    doorY: 1385,
    icon: '💰'
  },
  {
    id: 'building_inn',
    type: 'inn',
    label: 'PENGINAPAN',
    x: 730,
    y: 740,
    w: 160,
    h: 110,
    roofColor: '#1d4ed8',
    roofTrim: '#1e3a8a',
    wallColor: '#f1f5f9',
    doorX: 810,
    doorY: 850,
    icon: '🏨'
  },
  {
    id: 'house_1',
    type: 'house',
    label: 'Rumah Warga',
    x: 960,
    y: 730,
    w: 110,
    h: 85,
    roofColor: '#9a3412',
    roofTrim: '#7c2d12',
    wallColor: '#fde68a',
    doorX: 1015,
    doorY: 815,
    icon: '🏠'
  },
  {
    id: 'house_2',
    type: 'house',
    label: 'Rumah Warga',
    x: 1110,
    y: 730,
    w: 110,
    h: 85,
    roofColor: '#6d28d9',
    roofTrim: '#4c1d95',
    wallColor: '#e2e8f0',
    doorX: 1165,
    doorY: 815,
    icon: '🏠'
  },
  {
    id: 'house_3',
    type: 'house',
    label: 'Rumah Warga',
    x: 720,
    y: 940,
    w: 115,
    h: 85,
    roofColor: '#b45309',
    roofTrim: '#78350f',
    wallColor: '#fef3c7',
    doorX: 777,
    doorY: 1025,
    icon: '🏠'
  },
  {
    id: 'house_4',
    type: 'house',
    label: 'Rumah Warga',
    x: 720,
    y: 1100,
    w: 115,
    h: 85,
    roofColor: '#be123c',
    roofTrim: '#881337',
    wallColor: '#f8fafc',
    doorX: 777,
    doorY: 1185,
    icon: '🏠'
  },
  {
    id: 'house_5',
    type: 'house',
    label: 'Rumah Warga',
    x: 1320,
    y: 940,
    w: 115,
    h: 85,
    roofColor: '#0f766e',
    roofTrim: '#115e59',
    wallColor: '#fef3c7',
    doorX: 1377,
    doorY: 1025,
    icon: '🏠'
  },
  {
    id: 'house_6',
    type: 'house',
    label: 'Rumah Warga',
    x: 1320,
    y: 1110,
    w: 115,
    h: 85,
    roofColor: '#4338ca',
    roofTrim: '#312e81',
    wallColor: '#e2e8f0',
    doorX: 1377,
    doorY: 1195,
    icon: '🏠'
  },
  {
    id: 'house_7',
    type: 'house',
    label: 'Rumah Pandai Besi',
    x: 1270,
    y: 1290,
    w: 135,
    h: 95,
    roofColor: '#991b1b',
    roofTrim: '#450a0a',
    wallColor: '#cbd5e1',
    doorX: 1337,
    doorY: 1385,
    icon: '🏠'
  }
];

export const NPCS: Npc[] = [
  {
    id: 'brama',
    name: 'Kepala Desa Brama',
    role: 'Pemimpin Kota Eldoria',
    x: 1060,
    y: 1040,
    color: '#f59e0b',
    icon: '👑',
    dialog:
      'Selamat datang Ksatria! Buka menu MISI (tombol 📜) untuk menyelesaikan tugas kota dan menaklukkan Raja Golem Kegelapan di Altar Barat Laut!'
  },
  {
    id: 'sari',
    name: 'Sari Penjaga Penginapan',
    role: 'Pengelola Penginapan',
    x: 845,
    y: 880,
    color: '#38bdf8',
    icon: '🏨',
    dialog:
      'Jika HP dan Mana menipis setelah bertarung melawan monster di luar kota, masuklah ke Penginapan untuk beristirahat & menyimpan progressmu!'
  },
  {
    id: 'raka',
    name: 'Raka Pemburu Monster',
    role: 'Kapten Pengintai',
    x: 1220,
    y: 1140,
    color: '#a855f7',
    icon: '🏹',
    dialog:
      'Waspadalah di Altar Barat Laut (tanda tengkorak ungu di Minimap)! Raja Golem Kegelapan punya serangan hentakan tanah yang mematikan — menghindarlah saat lingkaran merah muncul!'
  },
  {
    id: 'darto',
    name: 'Warga Darto',
    role: 'Pedagang Keliling',
    x: 920,
    y: 1330,
    color: '#10b981',
    icon: '🪙',
    dialog:
      'Semua Gel Slime, Taring Goblin, hingga Mahkota Boss bisa kamu jual di Toko Pengepul di Barat Daya kota ini!'
  }
];

export const MONSTER_TYPES: MonsterTemplate[] = [
  {
    id: 'slime',
    name: 'Slime Hijau',
    hp: 42,
    dmg: 9,
    exp: 18,
    gold: [8, 14],
    speed: 48,
    radius: 10,
    color: '#22c55e',
    accentColor: '#86efac',
    loot: 'slime_gel',
    ringChance: 0
  },
  {
    id: 'goblin',
    name: 'Goblin Hutan',
    hp: 95,
    dmg: 16,
    exp: 34,
    gold: [18, 28],
    speed: 68,
    radius: 11,
    color: '#ef4444',
    accentColor: '#fca5a5',
    loot: 'goblin_fang',
    ringChance: 0.04
  },
  {
    id: 'wolf',
    name: 'Serigala Malam',
    hp: 165,
    dmg: 26,
    exp: 62,
    gold: [34, 50],
    speed: 92,
    radius: 12,
    color: '#6366f1',
    accentColor: '#a5b4fc',
    loot: 'wolf_pelt',
    ringChance: 0.08
  },
  {
    id: 'golem',
    name: 'Golem Batu',
    hp: 310,
    dmg: 42,
    exp: 115,
    gold: [65, 95],
    speed: 42,
    radius: 15,
    color: '#a855f7',
    accentColor: '#d8b4fe',
    loot: 'golem_core',
    ringChance: 0.14
  }
];

export const BOSS_TEMPLATE: MonsterTemplate = {
  id: 'boss_overlord',
  name: 'Raja Golem Kegelapan',
  hp: 1250,
  dmg: 64,
  exp: 420,
  gold: [280, 380],
  speed: 54,
  radius: 24,
  color: '#7e22ce',
  accentColor: '#f59e0b',
  loot: 'boss_crown',
  ringChance: 0.65,
  isBoss: true
};

export const QUESTS: QuestDef[] = [
  {
    id: 'q_gear',
    title: 'Persiapan Ksatria',
    desc: 'Kumpulkan Gold lalu beli 1 perlengkapan di Toko Senjata (Timur Laut Kota).',
    targetType: 'buy_gear',
    targetCount: 1,
    rewardGold: 60,
    rewardExp: 30,
    rewardItem: { itemId: 'potion_hp', qty: 2 }
  },
  {
    id: 'q_slime',
    title: 'Pembersihan Slime',
    desc: 'Kalahkan 5 Slime Hijau di hutan sekitar Eldoria.',
    targetType: 'kill',
    targetId: 'slime',
    targetCount: 5,
    rewardGold: 95,
    rewardExp: 65,
    rewardItem: { itemId: 'potion_hp', qty: 1 }
  },
  {
    id: 'q_goblin',
    title: 'Ancaman Goblin',
    desc: 'Kalahkan 5 Goblin Hutan yang berkeliaran di luar gerbang.',
    targetType: 'kill',
    targetId: 'goblin',
    targetCount: 5,
    rewardGold: 165,
    rewardExp: 115,
    rewardItem: { itemId: 'potion_mp', qty: 2 }
  },
  {
    id: 'q_wolf',
    title: 'Pemburu Malam',
    desc: 'Kalahkan 4 Serigala Malam di hutan dalam.',
    targetType: 'kill',
    targetId: 'wolf',
    targetCount: 4,
    rewardGold: 260,
    rewardExp: 185,
    rewardItem: { itemId: 'potion_hp', qty: 2 }
  },
  {
    id: 'q_golem',
    title: 'Penghancur Batu',
    desc: 'Kalahkan 3 Golem Batu di pinggiran peta.',
    targetType: 'kill',
    targetId: 'golem',
    targetCount: 3,
    rewardGold: 400,
    rewardExp: 280,
    rewardItem: { itemId: 'potion_hp', qty: 3 }
  },
  {
    id: 'q_boss',
    title: 'Legenda Eldoria',
    desc: 'Taklukkan Boss Raja Golem Kegelapan di Altar Barat Laut!',
    targetType: 'kill',
    targetId: 'boss_overlord',
    targetCount: 1,
    rewardGold: 750,
    rewardExp: 500,
    rewardItem: { itemId: 'ring_dragon', qty: 1 }
  }
];
