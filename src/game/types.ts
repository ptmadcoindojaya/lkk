export type EquipSlot = 'weapon' | 'shield' | 'armor' | 'ring';

export interface GearItem {
  id: string;
  name: string;
  type: EquipSlot | 'consumable';
  price: number;
  dmgBonus: number;
  armorBonus: number;
  healHp?: number;
  healMp?: number;
  tier?: number;
  icon: string;
  desc: string;
}

export interface LootItemInfo {
  id: string;
  name: string;
  type: 'material' | 'ring' | 'consumable';
  sellPrice: number;
  dmgBonus?: number;
  armorBonus?: number;
  healHp?: number;
  healMp?: number;
  icon: string;
  desc: string;
}

export interface EquippedItem {
  id: string;
  name: string;
  type: EquipSlot;
  dmgBonus: number;
  armorBonus: number;
  icon: string;
  desc: string;
}

export interface BagEntry {
  itemId: string;
  qty: number;
}

export interface Building {
  id: string;
  type: 'weapon_shop' | 'sell_shop' | 'inn' | 'house';
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  roofColor: string;
  roofTrim: string;
  wallColor: string;
  doorX: number;
  doorY: number;
  icon: string;
}

export interface Npc {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  color: string;
  icon: string;
  dialog: string;
}

export interface Tree {
  x: number;
  y: number;
  radius: number;
  variant: number;
}

export interface MonsterTemplate {
  id: string;
  name: string;
  hp: number;
  dmg: number;
  exp: number;
  gold: [number, number];
  speed: number;
  radius: number;
  color: string;
  accentColor: string;
  loot: string;
  ringChance: number;
  isBoss?: boolean;
}

export interface Monster extends MonsterTemplate {
  uid: number;
  x: number;
  y: number;
  spawnX: number;
  spawnY: number;
  maxHp: number;
  hitFlash: number;
  atkCd: number;
  wanderAngle: number;
  wanderTimer: number;
  // Boss special attack telegraph
  slamTimer?: number;
  slamTelegraph?: number;
  slamRadius?: number;
}

export interface GroundDrop {
  x: number;
  y: number;
  itemId: string;
  bob: number;
}

export interface Projectile {
  type: 'wind' | 'storm';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  dmg: number;
  life: number;
  hitIds: Set<number>;
}

export type SkillSlot = 1 | 2 | 3;

export interface SkillDef {
  slot: SkillSlot;
  name: string;
  reqLevel: number;
  mpCost: number;
  cooldown: number;
  icon: string;
  desc: string;
}

export interface ActiveAoeField {
  x: number;
  y: number;
  radius: number;
  dmgPerTick: number;
  duration: number;
  remaining: number;
  tickInterval: number;
  tickAccum: number;
  followPlayer: boolean;
  color: string;
  accentColor: string;
}

export interface EffectRing {
  x: number;
  y: number;
  color: string;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  fill?: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface QuestDef {
  id: string;
  title: string;
  desc: string;
  targetType: 'buy_gear' | 'kill';
  targetId?: string; // monster id
  targetCount: number;
  rewardGold: number;
  rewardExp: number;
  rewardItem?: { itemId: string; qty: number };
}

export interface QuestProgress {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  radius: number;
  speed: number;
  dirX: number;
  dirY: number;
  animTimer: number;
  animFrame: number;

  level: number;
  exp: number;
  nextExp: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  baseDmg: number;
  baseArmor: number;
  gold: number;

  attackCooldown: number;
  attackSwingTimer: number;
  invulnTimer: number;
  shieldHp: number;
  shieldMaxHp: number;
  shieldTimer: number;
  skillCd: Record<SkillSlot, number>;

  equipped: Record<EquipSlot, EquippedItem | null>;
  bag: BagEntry[];
  ownedGearIds: string[];

  totalKills: number;
  bossKills: number;
  playTimeSeconds: number;
}

export interface SettingsState {
  sfxEnabled: boolean;
  bgmEnabled: boolean;
  showMinimap: boolean;
}

export interface SaveDataV1 {
  version: 1;
  savedAt: number;
  player: {
    x: number;
    y: number;
    level: number;
    exp: number;
    nextExp: number;
    hp: number;
    maxHp: number;
    mp: number;
    maxMp: number;
    gold: number;
    equipped: Record<EquipSlot, EquippedItem | null>;
    bag: BagEntry[];
    ownedGearIds: string[];
    totalKills: number;
    bossKills: number;
    playTimeSeconds: number;
  };
  quests: Record<string, QuestProgress>;
  settings: SettingsState;
}

export type Interactable =
  | { kind: 'building'; data: Building }
  | { kind: 'npc'; data: Npc };
