import { audio } from './audio';
import { BOSS_ALTAR, LOOT_ITEMS, SKILL_CONFIG, WORLD_SIZE } from './data';
import type { GameState } from './state';
import type { Monster, SkillSlot } from './types';
import { checkWorldCollision, isPointInTown } from './world';

export function isSkillUnlocked(level: number, skillNum: SkillSlot): boolean {
  return level >= SKILL_CONFIG[skillNum].reqLevel;
}

export function performBasicAttack(state: GameState): void {
  const { player } = state;
  if (player.attackCooldown > 0) return;

  player.attackCooldown = 0.3;
  player.attackSwingTimer = 0.2;
  audio.playTone(320, 'sawtooth', 0.08, 0.06, 120);

  const stats = state.getStats();
  const reach = 40;
  const hitX = player.x + player.dirX * 22;
  const hitY = player.y + player.dirY * 22;

  let hitCount = 0;
  // Snapshot array so kills don't skip elements
  for (const m of [...state.monsters]) {
    if (Math.hypot(m.x - hitX, m.y - hitY) <= reach + m.radius) {
      damageMonster(state, m, stats.dmg);
      hitCount++;
    }
  }
  if (hitCount > 0) {
    audio.playTone(160, 'square', 0.09, 0.07, 70);
  }
}

export function activateSkill(state: GameState, skillNum: SkillSlot): void {
  const { player } = state;
  const cfg = SKILL_CONFIG[skillNum];

  if (!isSkillUnlocked(player.level, skillNum)) {
    state.notifyToast(
      `🔒 ${cfg.name} terkunci! Butuh Level ${cfg.reqLevel}.`,
      'border-rose-400'
    );
    return;
  }
  if (player.skillCd[skillNum] > 0) return;

  if (player.mp < cfg.mpCost) {
    state.notifyToast(`⚠️ Mana (MP) tidak cukup! Butuh ${cfg.mpCost} MP.`, 'border-sky-400');
    return;
  }

  const stats = state.getStats();
  player.mp -= cfg.mpCost;
  player.skillCd[skillNum] = cfg.cooldown;

  if (skillNum === 1) {
    // SKILL 1 (Lv.10): TEBASAN ANGIN — Proyektil gelombang angin menembus musuh
    audio.playTone(550, 'sine', 0.2, 0.07, 220);

    state.projectiles.push({
      type: 'wind',
      x: player.x + player.dirX * 16,
      y: player.y + player.dirY * 16,
      vx: player.dirX * 270,
      vy: player.dirY * 270,
      radius: 17,
      dmg: Math.round(stats.dmg * 1.55),
      life: 0.9,
      hitIds: new Set()
    });
    state.spawnFloatingText(player.x, player.y - 16, 'TEBASAN ANGIN!', '#38bdf8');
  } else if (skillNum === 2) {
    // SKILL 2 (Lv.25): PERISAI KSATRIA — Shield pelindung sementara yang menyerap damage
    const shieldAmount = Math.round(player.maxHp * 0.4 + stats.armor * 2.5);
    player.shieldHp = shieldAmount;
    player.shieldMaxHp = shieldAmount;
    player.shieldTimer = 6.0;

    audio.playTone(440, 'triangle', 0.14, 0.07, 660);
    window.setTimeout(() => audio.playTone(660, 'sine', 0.18, 0.07, 880), 90);

    state.spawnEffectRing(player.x, player.y, '#38bdf8', 46, true);
    state.spawnFloatingText(player.x, player.y - 18, `🛡️ SHIELD +${shieldAmount}!`, '#38bdf8');
  } else if (skillNum === 3) {
    // SKILL 3 (Lv.40): AMUKAN BADAI AoE — Serangan area berkelanjutan selama 1,5 detik
    audio.playTone(640, 'square', 0.25, 0.08, 160);
    state.screenShake = Math.max(state.screenShake, 0.22);

    const aoeDuration = 1.5;
    const tickInterval = 0.25; // 6 tick selama 1,5 detik
    state.activeAoeFields.push({
      x: player.x,
      y: player.y,
      radius: 105,
      dmgPerTick: Math.max(4, Math.round(stats.dmg * 0.65)),
      duration: aoeDuration,
      remaining: aoeDuration,
      tickInterval,
      tickAccum: tickInterval, // langsung memberi tick pertama saat aktif
      followPlayer: true,
      color: '#a855f7',
      accentColor: '#38bdf8'
    });

    state.spawnEffectRing(player.x, player.y, '#c084fc', 105);
    state.spawnFloatingText(player.x, player.y - 20, '⚡ BADAI AoE (1.5d)!', '#e879f9');
  }
  state.markHudDirty();
}

export function damageMonster(state: GameState, m: Monster, rawDmg: number, knockbackScale = 1): void {
  if (m.hp <= 0) return;

  const isCrit = Math.random() < 0.14;
  const variance = 0.9 + Math.random() * 0.2;
  const finalDmg = Math.max(1, Math.round(rawDmg * variance * (isCrit ? 1.5 : 1)));

  m.hp -= finalDmg;
  m.hitFlash = 0.14;
  state.spawnFloatingText(
    m.x,
    m.y - m.radius - 4,
    isCrit ? `CRIT -${finalDmg}!` : `-${finalDmg}`,
    isCrit ? '#f97316' : '#fde047'
  );

  // Lighter knockback on boss or sustained AoE ticks
  const kb = (m.isBoss ? 3 : 10) * knockbackScale;
  if (kb > 0.5) {
    const ang = Math.atan2(m.y - state.player.y, m.x - state.player.x);
    const nx = Math.max(40, Math.min(WORLD_SIZE - 40, m.x + Math.cos(ang) * kb));
    const ny = Math.max(40, Math.min(WORLD_SIZE - 40, m.y + Math.sin(ang) * kb));
    if (!checkWorldCollision(nx, ny, m.radius, state.trees)) {
      m.x = nx;
      m.y = ny;
    }
  }

  if (m.hp <= 0) {
    killMonster(state, m);
  }
}

function killMonster(state: GameState, m: Monster): void {
  const { player } = state;
  const goldGain = m.gold[0] + Math.floor(Math.random() * (m.gold[1] - m.gold[0] + 1));
  player.gold += goldGain;
  player.totalKills += 1;

  state.spawnEffectRing(m.x, m.y, m.color, m.isBoss ? 68 : 28);
  state.spawnFloatingText(m.x, m.y - 22, `+${goldGain}G +${m.exp}EXP`, '#4ade80');

  // Drop material
  state.groundDrops.push({
    x: m.x - 6,
    y: m.y,
    itemId: m.loot,
    bob: Math.random() * Math.PI * 2
  });

  // Rare ring drop
  if (Math.random() < m.ringChance) {
    const ringId = m.isBoss
      ? 'ring_dragon'
      : Math.random() < 0.5
        ? 'ring_power'
        : 'ring_guardian';
    state.groundDrops.push({
      x: m.x + 10,
      y: m.y + 6,
      itemId: ringId,
      bob: 0
    });
    state.notifyToast(
      `✨ DROP LANGKA! ${LOOT_ITEMS[ringId].name} jatuh di tanah!`,
      'border-purple-400'
    );
  }

  state.monsters = state.monsters.filter((item) => item.uid !== m.uid);
  state.addExp(m.exp);
  state.recordQuestEvent('kill', m.id);

  if (m.isBoss) {
    player.bossKills += 1;
    state.bossRespawnTimer = 45;
    state.screenShake = 0.35;
    audio.playBossDefeat();
    state.notifyToast(
      '👑 RAJA GOLEM KEGELAPAN DIKALAHKAN! Altar akan bangkit lagi dalam 45 detik.',
      'border-amber-400'
    );
    state.saveGame(true);
  } else {
    window.setTimeout(() => {
      if (state.running && state.monsters.filter((x) => !x.isBoss).length < 28) {
        state.spawnMonster();
      }
    }, 4000);
  }

  state.markHudDirty();
}

function hurtPlayer(state: GameState, rawDmg: number, knockbackX = 0, knockbackY = 0): void {
  const { player } = state;
  if (player.invulnTimer > 0) return;

  const stats = state.getStats();
  player.invulnTimer = 0.45;
  // Diminishing-returns RPG armor mitigation (smooth scaling, never 0-damage wall)
  const damageFactor = 100 / (100 + stats.armor * 2.2);
  let remainingDmg = Math.max(2, Math.round(rawDmg * damageFactor));

  // Skill 2 Shield absorbs incoming damage first
  if (player.shieldTimer > 0 && player.shieldHp > 0) {
    const absorbed = Math.min(player.shieldHp, remainingDmg);
    player.shieldHp -= absorbed;
    remainingDmg -= absorbed;
    audio.playTone(520, 'triangle', 0.08, 0.06, 740);
    state.spawnFloatingText(player.x, player.y - 24, `🛡️ -${absorbed}`, '#38bdf8');

    if (player.shieldHp <= 0) {
      player.shieldHp = 0;
      player.shieldMaxHp = 0;
      player.shieldTimer = 0;
      state.spawnEffectRing(player.x, player.y, '#38bdf8', 36);
      state.spawnFloatingText(player.x, player.y - 34, 'SHIELD PECAH!', '#7dd3fc');
    }
  }

  if (remainingDmg > 0) {
    player.hp = Math.max(0, player.hp - remainingDmg);
    state.screenShake = Math.max(state.screenShake, 0.12);
    audio.playTone(130, 'sawtooth', 0.12, 0.08, 60);
    state.spawnFloatingText(player.x, player.y - 16, `-${remainingDmg} HP`, '#fb7185');
  }

  if (knockbackX || knockbackY) {
    const nx = Math.max(30, Math.min(WORLD_SIZE - 30, player.x + knockbackX));
    const ny = Math.max(30, Math.min(WORLD_SIZE - 30, player.y + knockbackY));
    if (!checkWorldCollision(nx, ny, player.radius, state.trees)) {
      player.x = nx;
      player.y = ny;
    }
  }

  if (player.hp <= 0) {
    const goldLost = player.gold >= 20 ? Math.min(50, Math.floor(player.gold * 0.1)) : 0;
    player.gold = Math.max(0, player.gold - goldLost);
    player.x = 810;
    player.y = 875;
    player.hp = player.maxHp;
    player.mp = player.maxMp;
    player.shieldHp = 0;
    player.shieldMaxHp = 0;
    player.shieldTimer = 0;
    state.activeAoeFields = [];
    state.notifyToast(
      goldLost > 0
        ? `💫 Kamu pingsan & dirawat di Penginapan (-${goldLost}G biaya perawatan).`
        : '💫 Kamu pingsan dan dirawat di Penginapan Eldoria!',
      'border-rose-400'
    );
    state.saveGame(true);
  }
}

export function updateWorldSimulation(
  state: GameState,
  dt: number,
  moveVec: { x: number; y: number },
  allowControl: boolean
): void {
  const { player } = state;

  player.playTimeSeconds += dt;
  state.autoSaveTimer += dt;
  if (state.autoSaveTimer >= 10) {
    state.autoSaveTimer = 0;
    state.saveGame(true);
  }

  if (state.screenShake > 0) {
    state.screenShake = Math.max(0, state.screenShake - dt);
  }

  // Boss respawn countdown
  if (!state.getBoss() && state.bossRespawnTimer > 0) {
    state.bossRespawnTimer -= dt;
    if (state.bossRespawnTimer <= 0) {
      state.spawnBoss();
      state.notifyToast('⚠️ Raja Golem Kegelapan bangkit kembali di Altar Barat Laut!', 'border-purple-400');
    }
  }

  // Cooldowns, Shield duration & MP regen
  if (player.attackCooldown > 0) player.attackCooldown -= dt;
  if (player.attackSwingTimer > 0) player.attackSwingTimer -= dt;
  if (player.invulnTimer > 0) player.invulnTimer -= dt;
  if (player.shieldTimer > 0) {
    player.shieldTimer = Math.max(0, player.shieldTimer - dt);
    if (player.shieldTimer <= 0) {
      player.shieldHp = 0;
      player.shieldMaxHp = 0;
    }
  }
  ([1, 2, 3] as const).forEach((s) => {
    if (player.skillCd[s] > 0) player.skillCd[s] = Math.max(0, player.skillCd[s] - dt);
  });
  player.mp = Math.min(player.maxMp, player.mp + dt * 2.4);

  // Mild HP regen inside safe town
  const playerInTown = isPointInTown(player.x, player.y);
  if (playerInTown && player.hp < player.maxHp) {
    player.hp = Math.min(player.maxHp, player.hp + dt * 3.5);
  }

  // Movement
  const mag = Math.hypot(moveVec.x, moveVec.y);
  if (mag > 0.15 && allowControl) {
    const nx = moveVec.x / Math.max(1, mag);
    const ny = moveVec.y / Math.max(1, mag);
    player.dirX = nx;
    player.dirY = ny;

    const nextX = Math.max(30, Math.min(WORLD_SIZE - 30, player.x + nx * player.speed * dt));
    const nextY = Math.max(30, Math.min(WORLD_SIZE - 30, player.y + ny * player.speed * dt));

    if (!checkWorldCollision(nextX, player.y, player.radius, state.trees)) player.x = nextX;
    if (!checkWorldCollision(player.x, nextY, player.radius, state.trees)) player.y = nextY;

    player.animTimer += dt;
    if (player.animTimer > 0.15) {
      player.animTimer = 0;
      player.animFrame = (player.animFrame + 1) % 2;
    }
  } else {
    player.animFrame = 0;
  }

  // Auto-pickup ground drops
  state.groundDrops = state.groundDrops.filter((drop) => {
    drop.bob += dt * 4;
    if (Math.hypot(player.x - drop.x, player.y - drop.y) < 24) {
      const info = LOOT_ITEMS[drop.itemId];
      if (info) {
        state.addItemToBag(drop.itemId, 1);
        audio.playTone(760, 'sine', 0.08, 0.06, 980);
        state.spawnFloatingText(
          player.x,
          player.y - 16,
          `+1 ${info.name}`,
          info.type === 'ring' ? '#e879f9' : '#fde047'
        );
      }
      return false;
    }
    return true;
  });

  // Update skill projectiles
  state.projectiles = state.projectiles.filter((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    for (const m of [...state.monsters]) {
      if (!p.hitIds.has(m.uid) && Math.hypot(m.x - p.x, m.y - p.y) <= p.radius + m.radius) {
        p.hitIds.add(m.uid);
        damageMonster(state, m, p.dmg);
      }
    }
    return p.life > 0;
  });

  // Update Skill 3 Sustained AoE Fields (continuous periodic damage for 1.5s)
  state.activeAoeFields = state.activeAoeFields.filter((field) => {
    if (field.followPlayer) {
      field.x = player.x;
      field.y = player.y;
    }

    field.remaining -= dt;
    field.tickAccum += dt;
    while (field.tickAccum >= field.tickInterval && field.remaining > 0) {
      field.tickAccum -= field.tickInterval;
      let hitAny = false;
      for (const m of [...state.monsters]) {
        if (Math.hypot(m.x - field.x, m.y - field.y) <= field.radius + m.radius) {
          damageMonster(state, m, field.dmgPerTick, 0.25);
          hitAny = true;
        }
      }
      state.spawnEffectRing(field.x, field.y, field.accentColor, field.radius);
      audio.playTone(hitAny ? 480 : 340, 'sawtooth', 0.06, 0.045, 220);
    }

    return field.remaining > 0;
  });

  // Update Monsters & Boss AI
  for (const m of state.monsters) {
    if (m.hitFlash > 0) m.hitFlash -= dt;
    if (m.atkCd > 0) m.atkCd -= dt;

    const distPlayer = Math.hypot(player.x - m.x, player.y - m.y);
    const aggroRange = m.isBoss ? 250 : 165;

    if (m.isBoss) {
      // Boss telegraphed AoE slam logic
      if (m.slamTelegraph && m.slamTelegraph > 0) {
        m.slamTelegraph -= dt;
        if (m.slamTelegraph <= 0) {
          const rad = m.slamRadius ?? 95;
          state.spawnEffectRing(m.x, m.y, '#ef4444', rad, true);
          state.screenShake = Math.max(state.screenShake, 0.28);
          audio.playTone(95, 'sawtooth', 0.3, 0.1, 40);
          if (distPlayer <= rad + player.radius) {
            const ang = Math.atan2(player.y - m.y, player.x - m.x);
            hurtPlayer(state, Math.round(m.dmg * 1.45), Math.cos(ang) * 24, Math.sin(ang) * 24);
          }
        }
        continue; // Boss holds ground while telegraphing slam
      }

      if (distPlayer < aggroRange && !playerInTown) {
        m.slamTimer = (m.slamTimer ?? 4.5) - dt;
        if (m.slamTimer <= 0 && distPlayer < 130) {
          m.slamTimer = 5.0;
          m.slamTelegraph = 1.05; // 1.05s warning ring!
          state.spawnFloatingText(m.x, m.y - 34, '⚠️ HENTAKAN TANAH!', '#fb7185');
          audio.playTone(220, 'square', 0.18, 0.06, 150);
          continue;
        }
      }
    }

    if (distPlayer < aggroRange && !playerInTown) {
      // Keep boss loosely tethered to altar neighborhood
      const distFromAltar = Math.hypot(m.x - BOSS_ALTAR.x, m.y - BOSS_ALTAR.y);
      if (m.isBoss && distFromAltar > 280) {
        const ang = Math.atan2(BOSS_ALTAR.y - m.y, BOSS_ALTAR.x - m.x);
        m.x += Math.cos(ang) * m.speed * dt;
        m.y += Math.sin(ang) * m.speed * dt;
      } else {
        const ang = Math.atan2(player.y - m.y, player.x - m.x);
        const vx = Math.cos(ang) * m.speed * dt;
        const vy = Math.sin(ang) * m.speed * dt;
        if (!checkWorldCollision(m.x + vx, m.y, m.radius, state.trees)) m.x += vx;
        if (!checkWorldCollision(m.x, m.y + vy, m.radius, state.trees)) m.y += vy;

        if (distPlayer <= m.radius + player.radius + 6 && m.atkCd <= 0) {
          m.atkCd = m.isBoss ? 1.0 : 1.15;
          hurtPlayer(state, m.dmg);
        }
      }
    } else {
      // Patrol or return to boss altar
      if (m.isBoss) {
        const dHome = Math.hypot(m.spawnX - m.x, m.spawnY - m.y);
        if (dHome > 12) {
          const ang = Math.atan2(m.spawnY - m.y, m.spawnX - m.x);
          m.x += Math.cos(ang) * (m.speed * 0.7) * dt;
          m.y += Math.sin(ang) * (m.speed * 0.7) * dt;
        }
        // Boss regenerates slowly when left alone
        if (m.hp < m.maxHp) {
          m.hp = Math.min(m.maxHp, m.hp + dt * 15);
        }
      } else {
        m.wanderTimer -= dt;
        if (m.wanderTimer <= 0) {
          m.wanderTimer = 1.5 + Math.random() * 2.5;
          m.wanderAngle = Math.random() * Math.PI * 2;
        }
        const wx = Math.cos(m.wanderAngle) * (m.speed * 0.35) * dt;
        const wy = Math.sin(m.wanderAngle) * (m.speed * 0.35) * dt;
        const nx = Math.max(50, Math.min(WORLD_SIZE - 50, m.x + wx));
        const ny = Math.max(50, Math.min(WORLD_SIZE - 50, m.y + wy));
        if (!isPointInTown(nx, ny, 35) && !checkWorldCollision(nx, ny, m.radius, state.trees)) {
          m.x = nx;
          m.y = ny;
        }
      }
    }
  }

  // Update visual effects & floating texts
  state.effects = state.effects.filter((ef) => {
    ef.life -= dt;
    ef.r += (ef.maxR / ef.maxLife) * dt;
    return ef.life > 0;
  });

  state.floatingTexts = state.floatingTexts.filter((ft) => {
    ft.y -= 25 * dt;
    ft.life -= dt;
    return ft.life > 0;
  });
}
