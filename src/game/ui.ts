import { audio } from './audio';
import { LOOT_ITEMS, QUESTS, SHOP_GEAR, SKILL_CONFIG } from './data';
import { formatPlayTime } from './save';
import type { GameState } from './state';
import { findNearbyInteractable, getZoneName } from './world';

const MODAL_IDS = [
  'weaponShopModal',
  'sellShopModal',
  'innModal',
  'inventoryModal',
  'questModal',
  'npcModal',
  'pauseModal',
  'helpModal'
] as const;

export type ModalId = (typeof MODAL_IDS)[number];

export class GameUI {
  private state: GameState;
  private onReturnToTitle: () => void;

  constructor(state: GameState, onReturnToTitle: () => void) {
    this.state = state;
    this.onReturnToTitle = onReturnToTitle;
  }

  private el<T extends HTMLElement = HTMLElement>(id: string): T | null {
    return document.getElementById(id) as T | null;
  }

  public showToast(msg: string, borderColor = 'border-amber-400'): void {
    const area = this.el('toastArea');
    if (!area) return;

    const box = document.createElement('div');
    box.className = `rpg-panel border-2 ${borderColor} px-3 py-1.5 font-vt text-base sm:text-lg text-white text-center shadow-lg transition-all duration-200`;
    box.textContent = msg;
    area.appendChild(box);

    // Keep max 3 stacked toasts
    while (area.children.length > 3) {
      area.firstChild?.remove();
    }

    window.setTimeout(() => {
      box.style.opacity = '0';
      box.style.transform = 'translateY(-6px)';
      window.setTimeout(() => box.remove(), 220);
    }, 2600);
  }

  public openModal(id: ModalId): void {
    this.closeModals();
    const target = this.el(id);
    if (target) {
      target.classList.remove('hidden');
      target.classList.add('flex');
    }
    if (id === 'pauseModal') {
      this.state.paused = true;
      this.refreshPauseModal();
    }
  }

  public closeModals(): void {
    for (const id of MODAL_IDS) {
      const target = this.el(id);
      if (target) {
        target.classList.add('hidden');
        target.classList.remove('flex');
      }
    }
    this.state.paused = false;
  }

  public isAnyModalOpen(): boolean {
    return MODAL_IDS.some((id) => {
      const target = this.el(id);
      return target && !target.classList.contains('hidden');
    });
  }

  public handleInteraction(): void {
    if (this.isAnyModalOpen()) return;
    const target = findNearbyInteractable(this.state.player.x, this.state.player.y);
    if (!target) {
      this.showToast('ℹ️ Dekati pintu Toko, Penginapan, atau Warga untuk berinteraksi.', 'border-slate-400');
      return;
    }

    audio.playTone(440, 'triangle', 0.08, 0.06);

    if (target.kind === 'building') {
      const b = target.data;
      if (b.type === 'weapon_shop') this.openWeaponShop();
      else if (b.type === 'sell_shop') this.openSellShop();
      else if (b.type === 'inn') this.openModal('innModal');
    } else if (target.kind === 'npc') {
      const iconEl = this.el('npcIcon');
      const titleEl = this.el('npcTitle');
      const roleEl = this.el('npcRole');
      const msgEl = this.el('npcMessage');
      if (iconEl) iconEl.textContent = target.data.icon;
      if (titleEl) titleEl.textContent = target.data.name;
      if (roleEl) roleEl.textContent = target.data.role;
      if (msgEl) msgEl.textContent = `"${target.data.dialog}"`;
      this.openModal('npcModal');
    }
  }

  public openWeaponShop(): void {
    const goldEl = this.el('shopGoldText');
    const list = this.el('weaponShopItems');
    if (!list) return;
    if (goldEl) goldEl.textContent = String(this.state.player.gold);

    list.innerHTML = '';

    for (const item of SHOP_GEAR) {
      const isEquipped =
        item.type !== 'consumable' && this.state.player.equipped[item.type]?.id === item.id;
      const isOwned = item.type !== 'consumable' && this.state.player.ownedGearIds.includes(item.id);
      const canBuy = this.state.player.gold >= item.price;

      const row = document.createElement('div');
      row.className = `bg-slate-950 border ${
        item.tier === 2 ? 'border-amber-500/80' : 'border-slate-700'
      } p-2.5 flex items-center justify-between gap-2`;

      const rightAction = document.createElement('div');
      rightAction.className = 'shrink-0';

      if (isEquipped) {
        rightAction.innerHTML = `<span class="px-2.5 py-1 bg-emerald-900 border border-emerald-400 font-pixel text-[8px] text-emerald-300">DIPAKAI</span>`;
      } else if (isOwned) {
        const btn = document.createElement('button');
        btn.className =
          'px-2.5 py-1.5 btn-retro font-pixel text-[8px] bg-sky-600 hover:bg-sky-500 text-white cursor-pointer';
        btn.textContent = 'PAKAI';
        btn.addEventListener('click', () => {
          if (item.type !== 'consumable') {
            this.state.player.equipped[item.type] = {
              id: item.id,
              name: item.name,
              type: item.type,
              dmgBonus: item.dmgBonus,
              armorBonus: item.armorBonus,
              icon: item.icon,
              desc: item.desc
            };
            this.state.saveGame(true);
            this.showToast(`⚔️ Memakai ${item.name}!`, 'border-sky-400');
            this.updateHUD();
            this.openWeaponShop();
          }
        });
        rightAction.appendChild(btn);
      } else {
        const btn = document.createElement('button');
        btn.className = `px-3 py-1.5 btn-retro font-pixel text-[8px] sm:text-[9px] cursor-pointer ${
          canBuy ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-500'
        }`;
        btn.textContent = 'BELI';
        btn.addEventListener('click', () => {
          if (this.state.buyShopItem(item.id)) {
            this.openWeaponShop();
          }
        });
        rightAction.appendChild(btn);
      }

      row.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-10 h-10 bg-slate-900 border ${
            item.tier === 2 ? 'border-amber-400' : 'border-slate-600'
          } flex items-center justify-center text-xl shrink-0">
            ${item.icon}
          </div>
          <div class="min-w-0">
            <div class="font-pixel text-[8px] sm:text-[9px] text-white truncate">${item.name}</div>
            <div class="font-vt text-base text-emerald-300 leading-tight">${item.desc}</div>
            <div class="font-pixel text-[8px] text-amber-400 mt-0.5">🪙 ${item.price} Gold</div>
          </div>
        </div>
      `;
      row.appendChild(rightAction);
      list.appendChild(row);
    }

    this.openModal('weaponShopModal');
  }

  public openSellShop(): void {
    const goldEl = this.el('sellGoldText');
    const list = this.el('sellShopItems');
    if (!list) return;
    if (goldEl) goldEl.textContent = String(this.state.player.gold);

    list.innerHTML = '';

    const sellable = this.state.player.bag.filter((entry) => Boolean(LOOT_ITEMS[entry.itemId]));
    if (sellable.length === 0) {
      list.innerHTML = `
        <div class="text-center py-6 font-vt text-lg text-slate-400">
          Tas looting kosong. Basmi monster di luar kota untuk mendapatkan barang!
        </div>
      `;
    } else {
      for (const entry of sellable) {
        const info = LOOT_ITEMS[entry.itemId];
        if (!info) continue;
        const totalGold = info.sellPrice * entry.qty;

        const row = document.createElement('div');
        row.className = 'bg-slate-950 border border-slate-700 p-2.5 flex items-center justify-between gap-2';
        row.innerHTML = `
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 bg-slate-900 border border-slate-600 flex items-center justify-center text-lg shrink-0">
              ${info.icon}
            </div>
            <div class="min-w-0">
              <div class="font-pixel text-[8px] sm:text-[9px] text-white truncate">${info.name} <span class="text-amber-400">x${entry.qty}</span></div>
              <div class="font-vt text-sm text-slate-400">Harga satuan: 🪙 ${info.sellPrice} G</div>
            </div>
          </div>
        `;

        const btn = document.createElement('button');
        btn.className =
          'px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 btn-retro font-pixel text-[8px] text-white cursor-pointer shrink-0';
        btn.textContent = `JUAL +${totalGold}G`;
        btn.addEventListener('click', () => this.sellItemStack(entry.itemId));
        row.appendChild(btn);
        list.appendChild(row);
      }
    }

    this.openModal('sellShopModal');
  }

  public sellItemStack(itemId: string): void {
    const idx = this.state.player.bag.findIndex((i) => i.itemId === itemId);
    if (idx === -1) return;
    const entry = this.state.player.bag[idx];
    const info = LOOT_ITEMS[itemId];
    if (!info) return;

    const gain = info.sellPrice * entry.qty;
    this.state.player.gold += gain;
    this.state.player.bag.splice(idx, 1);
    audio.playTone(580, 'triangle', 0.1, 0.07);
    this.showToast(`💰 Terjual ${info.name} (+${gain} Gold)!`, 'border-emerald-400');
    this.state.saveGame(true);
    this.updateHUD();
    this.openSellShop();
  }

  public sellAllMaterials(): void {
    const materials = this.state.player.bag.filter(
      (entry) => LOOT_ITEMS[entry.itemId]?.type === 'material'
    );
    if (materials.length === 0) {
      this.showToast('ℹ️ Tidak ada material looting untuk dijual (Ramuan & Cincin disimpan aman).', 'border-slate-400');
      return;
    }

    let totalGain = 0;
    for (const entry of materials) {
      const info = LOOT_ITEMS[entry.itemId];
      if (info) totalGain += info.sellPrice * entry.qty;
    }
    this.state.player.bag = this.state.player.bag.filter(
      (entry) => LOOT_ITEMS[entry.itemId]?.type !== 'material'
    );
    this.state.player.gold += totalGain;
    audio.playTone(720, 'triangle', 0.15, 0.08);
    this.showToast(`💰 Semua material terjual! Total +${totalGain} Gold!`, 'border-emerald-400');
    this.state.saveGame(true);
    this.updateHUD();
    this.openSellShop();
  }

  public restAtInn(): void {
    const { player } = this.state;
    const cost = player.gold >= 25 ? 25 : 0;
    player.gold -= cost;
    player.hp = player.maxHp;
    player.mp = player.maxMp;
    this.closeModals();

    audio.playInnRest();
    this.state.spawnEffectRing(player.x, player.y, '#38bdf8', 48);
    this.state.saveGame(true);
    this.showToast('✨ HP & Mana pulih 100% dan progress tersimpan!', 'border-sky-400');
    this.updateHUD();
  }

  public openInventory(): void {
    const eqList = this.el('equippedList');
    const bagList = this.el('bagList');
    if (!eqList || !bagList) return;

    const slots: Array<{ key: 'weapon' | 'shield' | 'armor' | 'ring'; label: string; empty: string }> = [
      { key: 'weapon', label: 'SENJATA', empty: '🗡️' },
      { key: 'shield', label: 'PERISAI', empty: '🛡️' },
      { key: 'armor', label: 'ZIRAH', empty: '🦺' },
      { key: 'ring', label: 'CINCIN', empty: '💍' }
    ];

    eqList.innerHTML = slots
      .map((s) => {
        const item = this.state.player.equipped[s.key];
        return `
          <div class="bg-slate-900 border ${item ? 'border-amber-400' : 'border-slate-700'} px-2.5 py-1.5 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-base">${item ? item.icon : s.empty}</span>
              <div class="min-w-0">
                <div class="font-pixel text-[7px] text-slate-400">${s.label}</div>
                <div class="font-vt text-base leading-none truncate ${item ? 'text-amber-300' : 'text-slate-500'}">
                  ${item ? item.name : 'Kosong'}
                </div>
              </div>
            </div>
            ${
              item
                ? `<span class="font-vt text-sm text-emerald-400 shrink-0">${item.dmgBonus ? `+${item.dmgBonus}ATK ` : ''}${item.armorBonus ? `+${item.armorBonus}DEF` : ''}</span>`
                : ''
            }
          </div>
        `;
      })
      .join('');

    const stats = this.state.getStats();
    const atkEl = this.el('invAtk');
    const defEl = this.el('invDef');
    if (atkEl) atkEl.textContent = `${stats.dmg} DMG`;
    if (defEl) defEl.textContent = `${stats.armor} ARMOR`;

    bagList.innerHTML = '';
    if (this.state.player.bag.length === 0) {
      bagList.innerHTML = `<div class="text-center py-6 font-vt text-base text-slate-500">Tas masih kosong.</div>`;
    } else {
      for (const entry of this.state.player.bag) {
        const info = LOOT_ITEMS[entry.itemId];
        if (!info) continue;
        const isRing = info.type === 'ring';
        const isConsumable = info.type === 'consumable';

        const row = document.createElement('div');
        row.className = `bg-slate-900 border ${
          isRing ? 'border-purple-400' : isConsumable ? 'border-emerald-500/80' : 'border-slate-700'
        } p-2 flex items-center justify-between gap-2`;
        row.innerHTML = `
          <div class="flex items-center gap-2 min-w-0">
            <span class="text-base shrink-0">${info.icon}</span>
            <div class="min-w-0">
              <div class="flex items-center gap-1 min-w-0">
                <span class="font-pixel text-[8px] text-white truncate">${info.name}</span>
                <span class="font-pixel text-[8px] text-amber-400 shrink-0">x${entry.qty}</span>
              </div>
              <div class="font-vt text-sm text-slate-300 leading-tight">${info.desc}</div>
            </div>
          </div>
        `;

        if (isRing) {
          const btn = document.createElement('button');
          btn.className =
            'px-2 py-1 bg-purple-600 hover:bg-purple-500 btn-retro font-pixel text-[7px] text-white shrink-0 cursor-pointer';
          btn.textContent = 'PAKAI';
          btn.addEventListener('click', () => {
            if (this.state.equipRingFromBag(entry.itemId)) {
              this.openInventory();
            }
          });
          row.appendChild(btn);
        } else if (isConsumable) {
          const btn = document.createElement('button');
          btn.className =
            'px-2 py-1 bg-emerald-600 hover:bg-emerald-500 btn-retro font-pixel text-[7px] text-white shrink-0 cursor-pointer';
          btn.textContent = 'MINUM';
          btn.addEventListener('click', () => {
            if (this.state.consumeItemFromBag(entry.itemId)) {
              this.openInventory();
            }
          });
          row.appendChild(btn);
        }

        bagList.appendChild(row);
      }
    }

    this.openModal('inventoryModal');
  }

  public openQuestBoard(): void {
    const list = this.el('questList');
    if (!list) return;
    list.innerHTML = '';

    for (const def of QUESTS) {
      const prog = this.state.quests[def.id] ?? { progress: 0, completed: false, claimed: false };
      const pct = Math.min(100, Math.round((prog.progress / def.targetCount) * 100));

      const card = document.createElement('div');
      card.className = `bg-slate-950 border p-2.5 ${
        prog.claimed
          ? 'border-slate-700 opacity-65'
          : prog.completed
            ? 'border-amber-400'
            : 'border-slate-600'
      }`;

      const rewardItemLabel = def.rewardItem
        ? ` + ${LOOT_ITEMS[def.rewardItem.itemId]?.icon ?? ''}${def.rewardItem.qty}`
        : '';

      card.innerHTML = `
        <div class="flex items-start justify-between gap-2 mb-1">
          <div class="min-w-0">
            <div class="font-pixel text-[8px] sm:text-[9px] ${prog.completed && !prog.claimed ? 'text-amber-300' : 'text-white'}">${def.title}</div>
            <div class="font-vt text-base text-slate-300 leading-tight mt-0.5">${def.desc}</div>
          </div>
          <div class="font-pixel text-[8px] shrink-0 ${prog.completed ? 'text-emerald-400' : 'text-slate-300'}">
            ${prog.progress}/${def.targetCount}
          </div>
        </div>
        <div class="bar-frame mb-2">
          <div class="h-full ${prog.completed ? 'bg-emerald-400' : 'bg-amber-400'}" style="width:${pct}%"></div>
        </div>
        <div class="flex items-center justify-between gap-2">
          <span class="font-vt text-sm sm:text-base text-amber-300">Hadiah: 🪙${def.rewardGold}G • ⭐${def.rewardExp} EXP${rewardItemLabel}</span>
          <div class="quest-action shrink-0"></div>
        </div>
      `;

      const actionHost = card.querySelector('.quest-action');
      if (actionHost) {
        if (prog.claimed) {
          actionHost.innerHTML = `<span class="font-pixel text-[7px] text-slate-400">SELESAI ✓</span>`;
        } else if (prog.completed) {
          const btn = document.createElement('button');
          btn.className =
            'px-2.5 py-1 bg-amber-500 hover:bg-amber-400 btn-retro font-pixel text-[8px] text-slate-950 cursor-pointer animate-pulse';
          btn.textContent = 'KLAIM!';
          btn.addEventListener('click', () => {
            if (this.state.claimQuestReward(def.id)) {
              this.openQuestBoard();
            }
          });
          actionHost.appendChild(btn);
        } else {
          actionHost.innerHTML = `<span class="font-pixel text-[7px] text-sky-300">BERJALAN</span>`;
        }
      }

      list.appendChild(card);
    }

    this.openModal('questModal');
  }

  public refreshPauseModal(): void {
    const statEl = this.el('pauseStatsSummary');
    if (statEl) {
      const p = this.state.player;
      statEl.textContent = `LV.${p.level} • 🪙 ${p.gold}G • ⚔️ ${p.totalKills} Monster • 👑 ${p.bossKills} Boss • ⏱️ ${formatPlayTime(p.playTimeSeconds)}`;
    }
    const saveEl = this.el('pauseLastSaved');
    if (saveEl) {
      saveEl.textContent = `Terakhir disimpan: ${this.state.lastSavedLabel}`;
    }

    const sfxBtn = this.el('btnPauseSfx');
    if (sfxBtn) {
      sfxBtn.textContent = this.state.settings.sfxEnabled ? 'SFX: NYALA 🔊' : 'SFX: MATI 🔇';
    }
    const bgmBtn = this.el('btnPauseBgm');
    if (bgmBtn) {
      bgmBtn.textContent = this.state.settings.bgmEnabled ? 'MUSIK 8-BIT: NYALA 🎵' : 'MUSIK 8-BIT: MATI 🔇';
    }
    const mapBtn = this.el('btnPauseMinimap');
    if (mapBtn) {
      mapBtn.textContent = this.state.settings.showMinimap ? 'MINIMAP: TAMPIL 🗺️' : 'MINIMAP: SEMBUNYI';
    }
  }

  public returnToTitle(): void {
    this.state.saveGame(true);
    this.closeModals();
    this.state.running = false;
    this.onReturnToTitle();
  }

  public updateHUD(): void {
    const { player } = this.state;

    const lvEl = this.el('hudLevelBadge');
    if (lvEl) lvEl.textContent = `LV.${player.level}`;

    const zoneEl = this.el('hudZoneName');
    if (zoneEl) zoneEl.textContent = getZoneName(player.x, player.y);

    const hpText = this.el('hudHpText');
    const hpBar = this.el('hudHpBar');
    if (hpText) hpText.textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;
    if (hpBar) hpBar.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;

    // Active Shield bar (Skill 2)
    const shieldRow = this.el('hudShieldRow');
    const shieldText = this.el('hudShieldText');
    const shieldBar = this.el('hudShieldBar');
    if (shieldRow) {
      const hasShield = player.shieldTimer > 0 && player.shieldHp > 0 && player.shieldMaxHp > 0;
      shieldRow.classList.toggle('hidden', !hasShield);
      if (hasShield) {
        if (shieldText) {
          shieldText.textContent = `${Math.ceil(player.shieldHp)} (${player.shieldTimer.toFixed(1)}d)`;
        }
        if (shieldBar) {
          shieldBar.style.width = `${Math.max(0, (player.shieldHp / player.shieldMaxHp) * 100)}%`;
        }
      }
    }

    const mpText = this.el('hudMpText');
    const mpBar = this.el('hudMpBar');
    if (mpText) mpText.textContent = `${Math.floor(player.mp)}/${player.maxMp}`;
    if (mpBar) mpBar.style.width = `${Math.max(0, (player.mp / player.maxMp) * 100)}%`;

    const expText = this.el('hudExpText');
    const expBar = this.el('hudExpBar');
    if (expText) expText.textContent = `${player.exp}/${player.nextExp}`;
    if (expBar) expBar.style.width = `${Math.min(100, (player.exp / player.nextExp) * 100)}%`;

    const stats = this.state.getStats();
    const atkEl = this.el('hudAtk');
    const defEl = this.el('hudDef');
    const goldEl = this.el('hudGold');
    if (atkEl) atkEl.textContent = String(stats.dmg);
    if (defEl) defEl.textContent = String(stats.armor);
    if (goldEl) goldEl.textContent = String(player.gold);

    // Bag badge
    const totalItems = player.bag.reduce((sum, i) => sum + i.qty, 0);
    const bagBadge = this.el('bagCountBadge');
    if (bagBadge) {
      if (totalItems > 0) {
        bagBadge.textContent = String(totalItems);
        bagBadge.classList.remove('hidden');
      } else {
        bagBadge.classList.add('hidden');
      }
    }

    // Quest badge & mini tracker
    const claimableCount = this.state.getClaimableQuestCount();
    const questBadge = this.el('questCountBadge');
    if (questBadge) {
      if (claimableCount > 0) {
        questBadge.textContent = String(claimableCount);
        questBadge.classList.remove('hidden');
      } else {
        questBadge.classList.add('hidden');
      }
    }

    const activeQuest = this.state.getActiveQuest();
    const tracker = this.el('hudQuestTracker');
    const trackerText = this.el('hudQuestText');
    if (tracker && trackerText) {
      if (activeQuest) {
        tracker.classList.remove('hidden');
        trackerText.textContent = activeQuest.prog.completed
          ? `✨ Klaim: ${activeQuest.def.title}!`
          : `📜 ${activeQuest.def.title} (${activeQuest.prog.progress}/${activeQuest.def.targetCount})`;
      } else {
        tracker.classList.add('hidden');
      }
    }

    // Quick HP Potion button count
    const hpPotionCount = player.bag.find((i) => i.itemId === 'potion_hp')?.qty ?? 0;
    const potionBadge = this.el('quickPotionCount');
    const btnQuickPotion = this.el('btnQuickPotion');
    if (potionBadge) potionBadge.textContent = String(hpPotionCount);
    if (btnQuickPotion) {
      btnQuickPotion.classList.toggle('opacity-45', hpPotionCount === 0);
    }

    // Minimap visibility
    const minimapWrap = this.el('minimapWrap');
    if (minimapWrap) {
      minimapWrap.classList.toggle('hidden', !this.state.settings.showMinimap);
    }

    // Boss HP Bar when close to Boss
    const boss = this.state.getBoss();
    const bossBanner = this.el('bossHudBanner');
    if (bossBanner) {
      if (boss && Math.hypot(player.x - boss.x, player.y - boss.y) < 330) {
        bossBanner.classList.remove('hidden');
        const bossHpText = this.el('bossHpText');
        const bossHpBar = this.el('bossHpBar');
        if (bossHpText) bossHpText.textContent = `${Math.max(0, Math.ceil(boss.hp))}/${boss.maxHp}`;
        if (bossHpBar) bossHpBar.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
      } else {
        bossBanner.classList.add('hidden');
      }
    }

    // Skills lock (Lv.10 / Lv.25 / Lv.40) & cooldowns + active glow
    const aoeActive = this.state.activeAoeFields.length > 0;
    const shieldActive = player.shieldTimer > 0 && player.shieldHp > 0;

    ([1, 2, 3] as const).forEach((s) => {
      const cfg = SKILL_CONFIG[s];
      const btnEl = this.el(`btnSkill${s}`);
      const lockEl = this.el(`lockSkill${s}`);
      const cdEl = this.el(`cdSkill${s}`);
      const unlocked = player.level >= cfg.reqLevel;

      if (lockEl) {
        lockEl.textContent = `LV${cfg.reqLevel}`;
        lockEl.classList.toggle('hidden', unlocked);
      }
      if (btnEl) {
        btnEl.classList.toggle('ring-2', (s === 2 && shieldActive) || (s === 3 && aoeActive));
        btnEl.classList.toggle('ring-white', (s === 2 && shieldActive) || (s === 3 && aoeActive));
      }
      if (cdEl) {
        if (unlocked && player.skillCd[s] > 0) {
          cdEl.classList.remove('hidden');
          cdEl.classList.add('flex');
          cdEl.textContent = player.skillCd[s].toFixed(1);
        } else {
          cdEl.classList.add('hidden');
          cdEl.classList.remove('flex');
        }
      }
    });

    // Context highlight on Interact button
    const near = findNearbyInteractable(player.x, player.y);
    const btnInt = this.el('btnInteract');
    const iconInt = this.el('btnInteractIcon');
    if (btnInt && iconInt) {
      if (near) {
        btnInt.classList.remove('bg-slate-800', 'border-slate-400');
        btnInt.classList.add('bg-amber-500', 'border-white', 'animate-pulse');
        iconInt.textContent = near.kind === 'building' ? near.data.icon : near.data.icon;
      } else {
        btnInt.classList.add('bg-slate-800', 'border-slate-400');
        btnInt.classList.remove('bg-amber-500', 'border-white', 'animate-pulse');
        iconInt.textContent = '💬';
      }
    }
  }
}
