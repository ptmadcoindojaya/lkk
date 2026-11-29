import { audio } from './audio';
import {
  BOSS_ALTAR,
  BOSS_TEMPLATE,
  LOOT_ITEMS,
  MONSTER_TYPES,
  QUESTS,
  SHOP_GEAR,
  SKILL_CONFIG,
  WORLD_SIZE
} from './data';
import { loadSaveData, writeSaveData } from './save';
import type {
  ActiveAoeField,
  EffectRing,
  FloatingText,
  GroundDrop,
  Monster,
  PlayerState,
  Projectile,
  QuestProgress,
  SaveDataV1,
  SettingsState,
  Tree
} from './types';
import { generateForestTrees, isPointInTown } from './world';

export type ToastCallback = (msg: string, borderColor?: string) => void;

export function calcNextExp(level: number): number {
  const n = Math.max(0, level - 1);
  return Math.round((80 + n * 30 + n * n * 2.5) / 10) * 10;
}

export class GameState {
  public player: PlayerState;
  public trees: Tree[];
  public monsters: Monster[] = [];
  public groundDrops: GroundDrop[] = [];
  public projectiles: Projectile[] = [];
  public activeAoeFields: ActiveAoeField[] = [];
  public effects: EffectRing[] = [];
  public floatingTexts: FloatingText[] = [];
  public quests: Record<string, QuestProgress> = {};
  public settings: SettingsState = {
    sfxEnabled: true,
    bgmEnabled: false,
    showMinimap: true
  };

  public running = false;
  public paused = false;
  public screenShake = 0;
  public bossRespawnTimer = 0;
  public autoSaveTimer = 0;
  public lastSavedLabel = 'Belum disimpan';

  private nextMonsterUid = 1;
  private onToast: ToastCallback;
  private onHudDirty: () => void;

  constructor(onToast: ToastCallback, onHudDirty: () => void) {
    this.onToast = onToast;
    this.onHudDirty = onHudDirty;
    this.trees = generateForestTrees();
    this.player = this.createFreshPlayer();
    this.initFreshQuests();
  }

  public notifyToast(msg: string, borderColor = 'border-amber-400'): void {
    this.onToast(msg, borderColor);
  }

  public markHudDirty(): void {
    this.onHudDirty();
  }

  private createFreshPlayer(): PlayerState {
    return {
      x: 1100,
      y: 1100,
      radius: 10,
      speed: 118,
      dirX: 0,
      dirY: 1,
      animTimer: 0,
      animFrame: 0,

      level: 1,
      exp: 0,
      nextExp: calcNextExp(1),
      hp: 120,
      maxHp: 120,
      mp: 60,
      maxMp: 60,
      baseDmg: 12,
      baseArmor: 2,
      gold: 60,

      attackCooldown: 0,
      attackSwingTimer: 0,
      invulnTimer: 0,
      shieldHp: 0,
      shieldMaxHp: 0,
      shieldTimer: 0,
      skillCd: { 1: 0, 2: 0, 3: 0 },

      equipped: {
        weapon: null,
        shield: null,
        armor: null,
        ring: null
      },
      bag: [{ itemId: 'potion_hp', qty: 1 }],
      ownedGearIds: [],

      totalKills: 0,
      bossKills: 0,
      playTimeSeconds: 0
    };
  }

  private initFreshQuests(): void {
    this.quests = {};
    for (const q of QUESTS) {
      this.quests[q.id] = { progress: 0, completed: false, claimed: false };
    }
  }

  public startNewGame(): void {
    this.player = this.createFreshPlayer();
    this.initFreshQuests();
    this.monsters = [];
    this.groundDrops = [];
    this.projectiles = [];
    this.activeAoeFields = [];
    this.effects = [];
    this.floatingTexts = [];
    this.bossRespawnTimer = 0;
    this.screenShake = 0;

    this.populateMonsters();
    this.spawnBoss();
    this.running = true;
    this.paused = false;
    this.saveGame(true);
    this.markHudDirty();
  }

  public loadSavedGame(): boolean {
    const data = loadSaveData();
    if (!data) return false;

    const fresh = this.createFreshPlayer();
    const syncEquipped = <T extends 'weapon' | 'shield' | 'armor' | 'ring'>(
      slot: T,
      savedItem: PlayerState['equipped'][T] | undefined
    ): PlayerState['equipped'][T] => {
      if (!savedItem) return null;
      if (slot === 'ring') {
        const info = LOOT_ITEMS[savedItem.id];
        if (!info) return savedItem;
        return {
          ...savedItem,
          name: info.name,
          dmgBonus: info.dmgBonus ?? 0,
          armorBonus: info.armorBonus ?? 0,
          desc: info.desc
        };
      }
      const gear = SHOP_GEAR.find((g) => g.id === savedItem.id);
      if (!gear) return savedItem;
      return {
        ...savedItem,
        name: gear.name,
        dmgBonus: gear.dmgBonus,
        armorBonus: gear.armorBonus,
        desc: gear.desc
      };
    };

    const loadedLevel = Math.max(1, data.player.level ?? 1);
    const syncedNextExp = calcNextExp(loadedLevel);
    const syncedMaxHp = 120 + (loadedLevel - 1) * 28;
    const syncedMaxMp = 60 + (loadedLevel - 1) * 14;

    this.player = {
      ...fresh,
      ...data.player,
      baseDmg: fresh.baseDmg,
      baseArmor: fresh.baseArmor,
      level: loadedLevel,
      nextExp: syncedNextExp,
      exp: Math.min(data.player.exp ?? 0, syncedNextExp - 1),
      maxHp: syncedMaxHp,
      hp: Math.min(data.player.hp ?? syncedMaxHp, syncedMaxHp),
      maxMp: syncedMaxMp,
      mp: Math.min(data.player.mp ?? syncedMaxMp, syncedMaxMp),
      equipped: {
        weapon: syncEquipped('weapon', data.player.equipped?.weapon),
        shield: syncEquipped('shield', data.player.equipped?.shield),
        armor: syncEquipped('armor', data.player.equipped?.armor),
        ring: syncEquipped('ring', data.player.equipped?.ring)
      },
      bag: Array.isArray(data.player.bag) ? data.player.bag : [],
      ownedGearIds: Array.isArray(data.player.ownedGearIds) ? data.player.ownedGearIds : []
    };

    this.initFreshQuests();
    if (data.quests) {
      for (const q of QUESTS) {
        if (data.quests[q.id]) {
          this.quests[q.id] = { ...data.quests[q.id] };
        }
      }
    }

    if (data.settings) {
      this.settings = { ...this.settings, ...data.settings };
      audio.setSfxEnabled(this.settings.sfxEnabled);
      audio.setBgmEnabled(this.settings.bgmEnabled);
    }

    this.monsters = [];
    this.groundDrops = [];
    this.projectiles = [];
    this.activeAoeFields = [];
    this.effects = [];
    this.floatingTexts = [];
    this.bossRespawnTimer = 0;
    this.screenShake = 0;

    this.populateMonsters();
    this.spawnBoss();
    this.running = true;
    this.paused = false;
    this.updateLastSavedLabel(data.savedAt);
    this.markHudDirty();
    return true;
  }

  public saveGame(silent = false): boolean {
    const payload: SaveDataV1 = {
      version: 1,
      savedAt: Date.now(),
      player: {
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
        level: this.player.level,
        exp: this.player.exp,
        nextExp: this.player.nextExp,
        hp: Math.ceil(this.player.hp),
        maxHp: this.player.maxHp,
        mp: Math.floor(this.player.mp),
        maxMp: this.player.maxMp,
        gold: this.player.gold,
        equipped: this.player.equipped,
        bag: this.player.bag,
        ownedGearIds: this.player.ownedGearIds,
        totalKills: this.player.totalKills,
        bossKills: this.player.bossKills,
        playTimeSeconds: Math.floor(this.player.playTimeSeconds)
      },
      quests: this.quests,
      settings: this.settings
    };

    const ok = writeSaveData(payload);
    if (ok) {
      this.updateLastSavedLabel(payload.savedAt);
      if (!silent) {
        this.notifyToast('💾 Progress berhasil disimpan!', 'border-emerald-400');
      }
    }
    return ok;
  }

  private updateLastSavedLabel(timestamp: number): void {
    const d = new Date(timestamp);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    this.lastSavedLabel = `${hh}:${mm}:${ss}`;
  }

  public getStats(): { dmg: number; armor: number } {
    let dmg = this.player.baseDmg + (this.player.level - 1) * 4;
    let armor = this.player.baseArmor + (this.player.level - 1) * 2;
    (['weapon', 'shield', 'armor', 'ring'] as const).forEach((slot) => {
      const item = this.player.equipped[slot];
      if (item) {
        dmg += item.dmgBonus || 0;
        armor += item.armorBonus || 0;
      }
    });
    return { dmg, armor };
  }

  public addExp(amount: number): void {
    this.player.exp += amount;
    let leveledUp = false;
    while (this.player.exp >= this.player.nextExp) {
      this.player.exp -= this.player.nextExp;
      this.player.level++;
      this.player.nextExp = calcNextExp(this.player.level);
      this.player.maxHp += 28;
      this.player.hp = this.player.maxHp;
      this.player.maxMp += 14;
      this.player.mp = this.player.maxMp;
      leveledUp = true;

      audio.playLevelUp();
      this.spawnEffectRing(this.player.x, this.player.y, '#fbbf24', 58);

      const unlockedSkills = Object.values(SKILL_CONFIG).filter(
        (s) => s.reqLevel === this.player.level
      );
      const skillUnlockMsg = unlockedSkills.length
        ? ` | Skill Baru: ${unlockedSkills.map((s) => s.name).join(', ')}!`
        : '';
      this.notifyToast(`🎉 NAIK LEVEL ${this.player.level}!${skillUnlockMsg}`, 'border-amber-400');
    }
    if (leveledUp) {
      this.saveGame(true);
    }
    this.markHudDirty();
  }

  public addItemToBag(itemId: string, qty = 1): void {
    const existing = this.player.bag.find((i) => i.itemId === itemId);
    if (existing) {
      existing.qty += qty;
    } else {
      this.player.bag.push({ itemId, qty });
    }
    this.markHudDirty();
  }

  public consumeItemFromBag(itemId: string): boolean {
    const idx = this.player.bag.findIndex((i) => i.itemId === itemId);
    if (idx === -1) return false;
    const info = LOOT_ITEMS[itemId];
    if (!info || info.type !== 'consumable') return false;

    if (info.healHp) {
      if (this.player.hp >= this.player.maxHp) {
        this.notifyToast('ℹ️ HP kamu sudah penuh!', 'border-slate-400');
        return false;
      }
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + info.healHp);
      this.spawnFloatingText(this.player.x, this.player.y - 16, `+${info.healHp} HP`, '#4ade80');
      this.spawnEffectRing(this.player.x, this.player.y, '#4ade80', 32);
    }
    if (info.healMp) {
      if (this.player.mp >= this.player.maxMp) {
        this.notifyToast('ℹ️ Mana (MP) kamu sudah penuh!', 'border-slate-400');
        return false;
      }
      this.player.mp = Math.min(this.player.maxMp, this.player.mp + info.healMp);
      this.spawnFloatingText(this.player.x, this.player.y - 16, `+${info.healMp} MP`, '#38bdf8');
      this.spawnEffectRing(this.player.x, this.player.y, '#38bdf8', 32);
    }

    this.player.bag[idx].qty -= 1;
    if (this.player.bag[idx].qty <= 0) {
      this.player.bag.splice(idx, 1);
    }
    audio.playTone(620, 'sine', 0.12, 0.07, 880);
    this.saveGame(true);
    this.markHudDirty();
    return true;
  }

  public buyShopItem(gearId: string): boolean {
    const item = SHOP_GEAR.find((g) => g.id === gearId);
    if (!item) return false;
    if (this.player.gold < item.price) {
      this.notifyToast('❌ Gold tidak mencukupi!', 'border-rose-400');
      return false;
    }

    this.player.gold -= item.price;

    if (item.type === 'consumable') {
      this.addItemToBag(item.id, 1);
      audio.playTone(660, 'square', 0.1, 0.06);
      this.notifyToast(`🧪 Membeli ${item.name}!`, 'border-emerald-400');
    } else {
      this.player.equipped[item.type] = {
        id: item.id,
        name: item.name,
        type: item.type,
        dmgBonus: item.dmgBonus,
        armorBonus: item.armorBonus,
        icon: item.icon,
        desc: item.desc
      };
      if (!this.player.ownedGearIds.includes(item.id)) {
        this.player.ownedGearIds.push(item.id);
      }
      audio.playTone(660, 'square', 0.12, 0.07);
      this.notifyToast(`✅ Berhasil membeli & memakai ${item.name}!`, 'border-amber-400');
      this.recordQuestEvent('buy_gear');
    }

    this.saveGame(true);
    this.markHudDirty();
    return true;
  }

  public equipRingFromBag(itemId: string): boolean {
    const idx = this.player.bag.findIndex((i) => i.itemId === itemId);
    if (idx === -1) return false;
    const info = LOOT_ITEMS[itemId];
    if (!info || info.type !== 'ring') return false;

    if (this.player.equipped.ring) {
      this.addItemToBag(this.player.equipped.ring.id, 1);
    }

    this.player.equipped.ring = {
      id: itemId,
      name: info.name,
      type: 'ring',
      dmgBonus: info.dmgBonus ?? 0,
      armorBonus: info.armorBonus ?? 0,
      icon: info.icon,
      desc: info.desc
    };

    this.player.bag[idx].qty -= 1;
    if (this.player.bag[idx].qty <= 0) {
      this.player.bag.splice(idx, 1);
    }

    audio.playTone(620, 'square', 0.12, 0.07);
    this.notifyToast(`💍 Memasang ${info.name}!`, 'border-purple-400');
    this.saveGame(true);
    this.markHudDirty();
    return true;
  }

  public recordQuestEvent(type: 'buy_gear' | 'kill', targetId?: string): void {
    let anyCompleted = false;
    for (const q of QUESTS) {
      const state = this.quests[q.id];
      if (!state || state.completed) continue;
      if (q.targetType !== type) continue;
      if (type === 'kill' && q.targetId !== targetId) continue;

      state.progress = Math.min(q.targetCount, state.progress + 1);
      if (state.progress >= q.targetCount) {
        state.completed = true;
        anyCompleted = true;
        this.notifyToast(`📜 MISI SELESAI: ${q.title}! Klaim hadiah di menu MISI!`, 'border-amber-400');
        audio.playTone(740, 'triangle', 0.14, 0.07, 980);
      }
    }
    if (anyCompleted) {
      this.saveGame(true);
    }
    this.markHudDirty();
  }

  public claimQuestReward(questId: string): boolean {
    const def = QUESTS.find((q) => q.id === questId);
    const prog = this.quests[questId];
    if (!def || !prog || !prog.completed || prog.claimed) return false;

    prog.claimed = true;
    this.player.gold += def.rewardGold;
    if (def.rewardItem) {
      this.addItemToBag(def.rewardItem.itemId, def.rewardItem.qty);
    }
    this.addExp(def.rewardExp);

    audio.playLevelUp();
    this.notifyToast(
      `🏆 Hadiah diklaim: +${def.rewardGold}G & +${def.rewardExp} EXP!`,
      'border-amber-400'
    );
    this.saveGame(true);
    this.markHudDirty();
    return true;
  }

  public getActiveQuest(): { def: (typeof QUESTS)[number]; prog: QuestProgress } | null {
    // Prioritize claimable completed quests first
    for (const def of QUESTS) {
      const prog = this.quests[def.id];
      if (prog && prog.completed && !prog.claimed) {
        return { def, prog };
      }
    }
    for (const def of QUESTS) {
      const prog = this.quests[def.id];
      if (prog && !prog.completed) {
        return { def, prog };
      }
    }
    return null;
  }

  public getClaimableQuestCount(): number {
    return QUESTS.filter((q) => {
      const p = this.quests[q.id];
      return p && p.completed && !p.claimed;
    }).length;
  }

  public getBoss(): Monster | undefined {
    return this.monsters.find((m) => m.isBoss);
  }

  public populateMonsters(): void {
    while (this.monsters.filter((m) => !m.isBoss).length < 28) {
      this.spawnMonster();
    }
  }

  public spawnMonster(): void {
    let mx = 200;
    let my = 200;
    let tries = 0;

    do {
      mx = 100 + Math.random() * (WORLD_SIZE - 200);
      my = 100 + Math.random() * (WORLD_SIZE - 200);
      tries++;
    } while (
      (isPointInTown(mx, my, 80) || Math.hypot(mx - BOSS_ALTAR.x, my - BOSS_ALTAR.y) < BOSS_ALTAR.radius + 50) &&
      tries < 35
    );

    const distFromCenter = Math.hypot(mx - 1100, my - 1100);
    let typeIdx = 0;
    if (distFromCenter > 880) typeIdx = Math.random() < 0.45 ? 3 : 2;
    else if (distFromCenter > 720) typeIdx = Math.random() < 0.5 ? 2 : 1;
    else typeIdx = Math.random() < 0.65 ? 0 : 1;

    const tpl = MONSTER_TYPES[typeIdx];
    this.monsters.push({
      ...tpl,
      uid: this.nextMonsterUid++,
      x: mx,
      y: my,
      spawnX: mx,
      spawnY: my,
      maxHp: tpl.hp,
      hitFlash: 0,
      atkCd: 0,
      wanderAngle: Math.random() * Math.PI * 2,
      wanderTimer: 1 + Math.random() * 2
    });
  }

  public spawnBoss(): void {
    if (this.getBoss()) return;
    this.monsters.push({
      ...BOSS_TEMPLATE,
      uid: this.nextMonsterUid++,
      x: BOSS_ALTAR.x,
      y: BOSS_ALTAR.y,
      spawnX: BOSS_ALTAR.x,
      spawnY: BOSS_ALTAR.y,
      maxHp: BOSS_TEMPLATE.hp,
      hitFlash: 0,
      atkCd: 0,
      wanderAngle: 0,
      wanderTimer: 2,
      slamTimer: 4.5,
      slamTelegraph: 0,
      slamRadius: 95
    });
  }

  public spawnFloatingText(x: number, y: number, text: string, color = '#ffffff'): void {
    this.floatingTexts.push({ x, y, text, color, life: 0.95 });
  }

  public spawnEffectRing(x: number, y: number, color: string, maxR: number, fill = false): void {
    this.effects.push({ x, y, color, r: 6, maxR, life: 0.36, maxLife: 0.36, fill });
  }
}
