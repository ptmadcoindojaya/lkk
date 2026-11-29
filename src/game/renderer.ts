import { BOSS_ALTAR, BUILDINGS, LOOT_ITEMS, NPCS, TOWN_BOUNDS, WORLD_SIZE } from './data';
import type { GameState } from './state';
import type { Building, Monster, Npc } from './types';

export class PixelRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null;
  private minimapCtx: CanvasRenderingContext2D | null;
  public viewW = 360;
  public viewH = 640;

  constructor(canvas: HTMLCanvasElement, minimapCanvas: HTMLCanvasElement | null) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context not available');
    this.ctx = ctx;

    this.minimapCanvas = minimapCanvas;
    this.minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
    this.resize();
  }

  public resize(): void {
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;
    const pixelZoom = screenW < 640 ? 2 : 3;

    this.viewW = Math.max(240, Math.floor(screenW / pixelZoom));
    this.viewH = Math.max(240, Math.floor(screenH / pixelZoom));

    this.canvas.width = this.viewW;
    this.canvas.height = this.viewH;
    this.ctx.imageSmoothingEnabled = false;
  }

  public draw(state: GameState, timeMs: number): void {
    const { ctx, viewW, viewH } = this;
    const { player } = state;

    const shakeMag = state.screenShake > 0 ? state.screenShake * 10 : 0;
    const shakeX = shakeMag ? Math.round((Math.random() - 0.5) * shakeMag) : 0;
    const shakeY = shakeMag ? Math.round((Math.random() - 0.5) * shakeMag) : 0;

    const camX = Math.round(player.x - viewW / 2) + shakeX;
    const camY = Math.round(player.y - viewH / 2) + shakeY;

    ctx.save();
    ctx.translate(-camX, -camY);

    // 1. Forest grass background
    ctx.fillStyle = '#2d5a27';
    ctx.fillRect(camX, camY, viewW, viewH);

    // Pixel grass texture
    const tile = 32;
    const startCol = Math.floor(camX / tile) * tile;
    const startRow = Math.floor(camY / tile) * tile;
    for (let gx = startCol; gx < camX + viewW + tile; gx += tile) {
      for (let gy = startRow; gy < camY + viewH + tile; gy += tile) {
        const hash = ((gx * 37 + gy * 17) >>> 0) % 7;
        if (hash === 0) {
          ctx.fillStyle = '#366b2f';
          ctx.fillRect(gx + 6, gy + 8, 4, 2);
          ctx.fillRect(gx + 8, gy + 6, 2, 4);
        } else if (hash === 1) {
          ctx.fillStyle = '#23471e';
          ctx.fillRect(gx + 18, gy + 20, 4, 2);
        }
      }
    }

    // World outer border warning strip
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 12;
    ctx.strokeRect(18, 18, WORLD_SIZE - 36, WORLD_SIZE - 36);

    // 1b. Boss Altar (Northwest Sanctuary)
    this.drawBossAltar(timeMs);

    // 2. Eldoria Town stone plaza
    ctx.fillStyle = '#64748b';
    ctx.fillRect(
      TOWN_BOUNDS.minX,
      TOWN_BOUNDS.minY,
      TOWN_BOUNDS.maxX - TOWN_BOUNDS.minX,
      TOWN_BOUNDS.maxY - TOWN_BOUNDS.minY
    );

    ctx.fillStyle = '#475569';
    for (let tx = TOWN_BOUNDS.minX; tx < TOWN_BOUNDS.maxX; tx += 24) {
      for (let ty = TOWN_BOUNDS.minY; ty < TOWN_BOUNDS.maxY; ty += 24) {
        if (((tx + ty) / 24) % 2 === 0) {
          ctx.fillRect(tx + 1, ty + 1, 22, 22);
        }
      }
    }

    // Main cross roads to 4 gates
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(1065, 200, 70, 1800);
    ctx.fillRect(200, 1065, 1800, 70);

    // Subtle path leading towards Northwest Boss Altar
    ctx.fillStyle = '#52525b';
    for (let step = 0; step < 12; step++) {
      const px = 640 - step * 26;
      const py = 640 - step * 26;
      ctx.fillRect(px - 10, py - 10, 20, 20);
    }

    // Town walls & gates
    ctx.fillStyle = '#334155';
    ctx.fillRect(TOWN_BOUNDS.minX - 12, TOWN_BOUNDS.minY - 12, 437, 14);
    ctx.fillRect(1135, TOWN_BOUNDS.minY - 12, 437, 14);
    ctx.fillRect(TOWN_BOUNDS.minX - 12, TOWN_BOUNDS.maxY - 2, 437, 14);
    ctx.fillRect(1135, TOWN_BOUNDS.maxY - 2, 437, 14);
    ctx.fillRect(TOWN_BOUNDS.minX - 12, TOWN_BOUNDS.minY - 12, 14, 437);
    ctx.fillRect(TOWN_BOUNDS.minX - 12, 1135, 14, 437);
    ctx.fillRect(TOWN_BOUNDS.maxX - 2, TOWN_BOUNDS.minY - 12, 14, 437);
    ctx.fillRect(TOWN_BOUNDS.maxX - 2, 1135, 14, 437);

    // Town wall highlights
    ctx.fillStyle = '#475569';
    ctx.fillRect(TOWN_BOUNDS.minX - 12, TOWN_BOUNDS.minY - 12, 437, 3);
    ctx.fillRect(1135, TOWN_BOUNDS.minY - 12, 437, 3);

    // Central Town Well
    this.drawTownWell(1100, 1005);

    // 3. Buildings
    for (const b of BUILDINGS) {
      if (b.x + b.w < camX - 20 || b.x > camX + viewW + 20 || b.y + b.h < camY - 20 || b.y > camY + viewH + 20) {
        continue;
      }
      this.drawPixelBuilding(b);
    }

    // 4. Ground Loot Drops
    for (const d of state.groundDrops) {
      const info = LOOT_ITEMS[d.itemId];
      if (!info) continue;
      const by = Math.sin(d.bob) * 2.5;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(d.x - 5, d.y + 5, 10, 3);

      ctx.fillStyle = info.type === 'ring' ? '#c084fc' : '#fbbf24';
      ctx.fillRect(d.x - 5, d.y - 5 + by, 10, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(d.x - 2, d.y - 2 + by, 4, 4);
    }

    // 5. NPCs
    const hasClaimable = state.getClaimableQuestCount() > 0;
    for (const n of NPCS) {
      this.drawPixelNpc(n, n.id === 'brama' && hasClaimable, timeMs);
    }

    // 5b. Active Sustained AoE Fields (Skill 3 - beneath characters for clear area indicator)
    this.drawActiveAoeFields(state, timeMs);

    // 6. Monsters & Boss
    for (const m of state.monsters) {
      if (
        m.x < camX - 120 ||
        m.x > camX + viewW + 120 ||
        m.y < camY - 120 ||
        m.y > camY + viewH + 120
      ) {
        continue;
      }
      this.drawPixelMonster(m, timeMs);
    }

    // 7. Hero
    this.drawPixelHero(state, timeMs);

    // 8. Trees
    for (const t of state.trees) {
      if (t.x < camX - 40 || t.x > camX + viewW + 40 || t.y < camY - 40 || t.y > camY + viewH + 40) {
        continue;
      }
      this.drawPixelTree(t.x, t.y, t.variant);
    }

    // 9. Skill Projectiles
    for (const p of state.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.fillStyle = p.type === 'storm' ? '#e879f9' : '#38bdf8';
      ctx.fillRect(-10, -14, 6, 28);
      ctx.fillRect(-4, -10, 6, 20);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, -6, 4, 12);
      ctx.restore();
    }

    // 10. Effects
    for (const ef of state.effects) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.15, ef.life / ef.maxLife);
      if (ef.fill) {
        ctx.fillStyle = ef.color;
        ctx.globalAlpha = Math.max(0.05, (ef.life / ef.maxLife) * 0.35);
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = Math.max(0.2, ef.life / ef.maxLife);
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 11. Floating Combat Texts
    ctx.font = 'bold 11px "VT323", monospace';
    ctx.textAlign = 'center';
    for (const ft of state.floatingTexts) {
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }

    ctx.restore();

    // Draw Minimap if enabled
    if (state.settings.showMinimap) {
      this.drawMinimap(state, timeMs);
    }
  }

  private drawBossAltar(timeMs: number): void {
    const { ctx } = this;
    const { x, y, radius } = BOSS_ALTAR;

    // Dark obsidian altar circle
    ctx.fillStyle = '#1e1b2e';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#6b21a8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, radius - 4, 0, Math.PI * 2);
    ctx.stroke();

    // Pulsing inner rune circle
    const pulse = 0.45 + 0.35 * Math.sin(timeMs * 0.004);
    ctx.strokeStyle = `rgba(192, 132, 252, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.58, 0, Math.PI * 2);
    ctx.stroke();

    // 4 Corner torches
    const offsets = [
      [-64, -64],
      [64, -64],
      [-64, 64],
      [64, 64]
    ];
    for (const [ox, oy] of offsets) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + ox - 5, y + oy - 5, 10, 10);
      ctx.fillStyle = Math.floor(timeMs / 150) % 2 === 0 ? '#f97316' : '#fbbf24';
      ctx.fillRect(x + ox - 3, y + oy - 7, 6, 6);
    }
  }

  private drawTownWell(x: number, y: number): void {
    const { ctx } = this;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 16, y - 10, 32, 20);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(x - 12, y - 6, 24, 12);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x - 16, y - 22, 3, 14);
    ctx.fillRect(x + 13, y - 22, 3, 14);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(x - 18, y - 26, 36, 5);
  }

  private drawPixelBuilding(b: Building): void {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(b.x + 4, b.y + 6, b.w, b.h);

    ctx.fillStyle = b.wallColor;
    ctx.fillRect(b.x, b.y + 32, b.w, b.h - 32);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y + 32, b.w, b.h - 32);

    ctx.fillStyle = b.roofColor;
    ctx.fillRect(b.x - 4, b.y, b.w + 8, 36);
    ctx.fillStyle = b.roofTrim;
    ctx.fillRect(b.x - 4, b.y + 30, b.w + 8, 6);

    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let rx = b.x + 4; rx < b.x + b.w - 4; rx += 12) {
      ctx.fillRect(rx, b.y + 6, 6, 20);
    }

    ctx.fillStyle = '#451a03';
    ctx.fillRect(b.doorX - 10, b.y + b.h - 24, 20, 24);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(b.doorX + 5, b.y + b.h - 13, 3, 3);

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(b.x + 14, b.y + 46, 14, 14);
    ctx.fillRect(b.x + b.w - 28, b.y + 46, 14, 14);

    if (b.type !== 'house') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(b.x + b.w / 2 - 48, b.y + 10, 96, 14);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1;
      ctx.strokeRect(b.x + b.w / 2 - 48, b.y + 10, 96, 14);

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 7px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + 20);
    }
  }

  private drawPixelNpc(n: Npc, showMarker: boolean, timeMs: number): void {
    const { ctx } = this;
    const x = Math.round(n.x);
    const y = Math.round(n.y);

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x - 6, y + 8, 12, 4);

    ctx.fillStyle = n.color;
    ctx.fillRect(x - 6, y - 4, 12, 12);
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(x - 5, y - 12, 10, 8);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x - 5, y - 14, 10, 3);
    ctx.fillStyle = '#000000';
    ctx.fillRect(x - 3, y - 9, 2, 2);
    ctx.fillRect(x + 1, y - 9, 2, 2);

    if (showMarker) {
      const bob = Math.sin(timeMs * 0.008) * 2.5;
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x - 2, y - 27 + bob, 4, 7);
      ctx.fillRect(x - 2, y - 18 + bob, 4, 3);
    }
  }

  private drawActiveAoeFields(state: GameState, timeMs: number): void {
    const { ctx } = this;
    for (const field of state.activeAoeFields) {
      const progress = Math.max(0, Math.min(1, field.remaining / field.duration));
      const pulse = 0.5 + 0.5 * Math.sin(timeMs * 0.025);

      ctx.save();

      // Translucent AoE area fill
      ctx.fillStyle = `rgba(168, 85, 247, ${(0.12 + pulse * 0.08).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(field.x, field.y, field.radius, 0, Math.PI * 2);
      ctx.fill();

      // Crisp outer area indicator ring (dashed)
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(field.x, field.y, field.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Remaining duration countdown arc on outer edge
      ctx.strokeStyle = field.accentColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(
        field.x,
        field.y,
        field.radius - 3,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * progress
      );
      ctx.stroke();

      // Swirling pixel lightning / storm blades orbiting inside AoE
      const spin = timeMs * 0.009;
      for (let i = 0; i < 6; i++) {
        const ang = spin + (i * Math.PI * 2) / 6;
        const bx = field.x + Math.cos(ang) * (field.radius * 0.72);
        const by = field.y + Math.sin(ang) * (field.radius * 0.72);

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(ang + Math.PI / 2);
        ctx.fillStyle = i % 2 === 0 ? '#e879f9' : '#38bdf8';
        ctx.fillRect(-7, -2, 14, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-3, -1, 6, 2);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  private drawPixelHero(state: GameState, timeMs: number): void {
    const { ctx } = this;
    const { player } = state;
    const x = Math.round(player.x);
    const y = Math.round(player.y);
    const bob = player.animFrame === 1 ? -1 : 0;

    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 20) % 2 === 0) return;

    const isTier2Armor = player.equipped.armor?.id === 'armor_1200';
    const isTier2Sword = player.equipped.weapon?.id === 'sword_650';
    const isTier2Shield = player.equipped.shield?.id === 'shield_800';

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x - 7, y + 8, 14, 4);

    // Cape
    ctx.fillStyle = isTier2Armor ? '#991b1b' : player.equipped.armor ? '#dc2626' : '#2563eb';
    ctx.fillRect(x - 7, y - 4 + bob, 14, 11);

    // Torso Armor
    ctx.fillStyle = isTier2Armor ? '#fde047' : player.equipped.armor ? '#fbbf24' : '#cbd5e1';
    ctx.fillRect(x - 5, y - 4 + bob, 10, 10);

    // Legs
    ctx.fillStyle = '#1e293b';
    if (player.animFrame === 0) {
      ctx.fillRect(x - 5, y + 6, 4, 4);
      ctx.fillRect(x + 1, y + 6, 4, 4);
    } else {
      ctx.fillRect(x - 6, y + 5, 4, 4);
      ctx.fillRect(x + 2, y + 7, 4, 4);
    }

    // Head & Helmet
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(x - 5, y - 12 + bob, 10, 8);
    ctx.fillStyle = isTier2Armor ? '#facc15' : player.equipped.armor ? '#f59e0b' : '#94a3b8';
    ctx.fillRect(x - 6, y - 15 + bob, 12, 4);
    if (isTier2Armor) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x - 2, y - 18 + bob, 4, 3);
    }

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 3, y - 9 + bob, 2, 2);
    ctx.fillRect(x + 2, y - 9 + bob, 2, 2);

    // Shield
    if (player.equipped.shield) {
      ctx.fillStyle = isTier2Shield ? '#fbbf24' : '#38bdf8';
      ctx.fillRect(x - 10, y - 4 + bob, 5, 9);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 10, y - 4 + bob, 5, 9);
    }

    // Sword & Swing Arc
    const swordAngle = Math.atan2(player.dirY, player.dirX);
    ctx.save();
    ctx.translate(x, y - 2);
    if (player.attackSwingTimer > 0) {
      const swingOffset = (0.1 - player.attackSwingTimer) * 14;
      ctx.rotate(swordAngle + swingOffset);
      ctx.strokeStyle = isTier2Sword ? '#fb923c' : '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, isTier2Sword ? 25 : 22, -0.75, 0.75);
      ctx.stroke();
    } else {
      ctx.rotate(swordAngle - 0.5);
    }
    ctx.fillStyle = isTier2Sword ? '#fb923c' : player.equipped.weapon ? '#38bdf8' : '#e2e8f0';
    ctx.fillRect(6, -2, isTier2Sword ? 19 : player.equipped.weapon ? 16 : 12, 3);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(5, -4, 3, 7);
    ctx.restore();

    // Skill 2 Protective Shield Aura
    if (player.shieldTimer > 0 && player.shieldHp > 0) {
      const expiringBlink = player.shieldTimer < 1.2 && Math.floor(timeMs / 100) % 2 === 0;
      if (!expiringBlink) {
        const shieldR = 19 + Math.sin(timeMs * 0.01) * 1.2;
        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.beginPath();
        ctx.arc(x, y - 2, shieldR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y - 2, shieldR, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting pixel shield glints
        const spin = timeMs * 0.005;
        for (let i = 0; i < 4; i++) {
          const ang = spin + (i * Math.PI) / 2;
          const gx = Math.round(x + Math.cos(ang) * shieldR);
          const gy = Math.round(y - 2 + Math.sin(ang) * shieldR);
          ctx.fillStyle = i % 2 === 0 ? '#e0f2fe' : '#fbbf24';
          ctx.fillRect(gx - 2, gy - 2, 4, 4);
        }
        ctx.restore();
      }
    }
  }

  private drawPixelMonster(m: Monster, timeMs: number): void {
    const { ctx } = this;
    const x = Math.round(m.x);
    const y = Math.round(m.y);
    const r = m.radius;

    // Boss Slam Telegraph Warning Circle
    if (m.isBoss && m.slamTelegraph && m.slamTelegraph > 0) {
      const slamR = m.slamRadius ?? 95;
      const ratio = 1 - m.slamTelegraph / 1.05;
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.18)';
      ctx.beginPath();
      ctx.arc(x, y, slamR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, slamR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(6, slamR * ratio), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x - r + 2, y + r - 2, r * 2 - 4, 5);

    if (m.isBoss) {
      // Boss dark aura
      const auraR = r + 5 + Math.sin(timeMs * 0.008) * 2;
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, auraR, 0, Math.PI * 2);
      ctx.stroke();

      // Massive shoulders
      ctx.fillStyle = m.hitFlash > 0 ? '#ffffff' : '#581c87';
      ctx.fillRect(x - r - 5, y - r + 6, r * 2 + 10, r * 1.4);
    }

    // Body
    ctx.fillStyle = m.hitFlash > 0 ? '#ffffff' : m.color;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);

    // Top highlight
    if (m.hitFlash <= 0) {
      ctx.fillStyle = m.accentColor;
      ctx.fillRect(x - r + 2, y - r + 2, r * 2 - 4, 3);
    }

    // Boss golden crown
    if (m.isBoss) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x - 10, y - r - 6, 20, 6);
      ctx.fillRect(x - 10, y - r - 10, 4, 4);
      ctx.fillRect(x - 2, y - r - 11, 4, 5);
      ctx.fillRect(x + 6, y - r - 10, 4, 4);
    }

    // Eyes
    ctx.fillStyle = m.isBoss ? '#ef4444' : '#fef08a';
    const eyeSize = m.isBoss ? 5 : 3;
    ctx.fillRect(x - r + (m.isBoss ? 7 : 3), y - 4, eyeSize, eyeSize);
    ctx.fillRect(x + r - (m.isBoss ? 12 : 6), y - 4, eyeSize, eyeSize);

    // HP bar above injured monster (non-boss or always for boss)
    if (m.hp < m.maxHp || m.isBoss) {
      const barW = r * 2 + 6;
      const barY = y - r - (m.isBoss ? 18 : 7);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(x - barW / 2, barY, barW, 4);
      ctx.fillStyle = m.isBoss ? '#c084fc' : '#ef4444';
      ctx.fillRect(
        x - barW / 2 + 1,
        barY + 1,
        (barW - 2) * Math.max(0, m.hp / m.maxHp),
        2
      );
    }
  }

  private drawPixelTree(x: number, y: number, variant: number): void {
    const { ctx } = this;
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x - 4, y + 4, 8, 12);
    ctx.fillStyle = variant === 0 ? '#14532d' : '#164e63';
    ctx.fillRect(x - 14, y - 14, 28, 20);
    ctx.fillStyle = variant === 0 ? '#166534' : '#155e75';
    ctx.fillRect(x - 10, y - 20, 20, 12);
  }

  private drawMinimap(state: GameState, timeMs: number): void {
    const mCanvas = this.minimapCanvas;
    const mCtx = this.minimapCtx;
    if (!mCanvas || !mCtx) return;

    const w = mCanvas.width;
    const h = mCanvas.height;
    const scaleX = w / WORLD_SIZE;
    const scaleY = h / WORLD_SIZE;

    mCtx.clearRect(0, 0, w, h);

    // Forest ground
    mCtx.fillStyle = '#1b3b1a';
    mCtx.fillRect(0, 0, w, h);

    // Roads
    mCtx.fillStyle = '#64748b';
    mCtx.fillRect(1065 * scaleX, 200 * scaleY, Math.max(2, 70 * scaleX), 1800 * scaleY);
    mCtx.fillRect(200 * scaleX, 1065 * scaleY, 1800 * scaleX, Math.max(2, 70 * scaleY));

    // Town plaza
    mCtx.fillStyle = '#475569';
    mCtx.fillRect(
      TOWN_BOUNDS.minX * scaleX,
      TOWN_BOUNDS.minY * scaleY,
      (TOWN_BOUNDS.maxX - TOWN_BOUNDS.minX) * scaleX,
      (TOWN_BOUNDS.maxY - TOWN_BOUNDS.minY) * scaleY
    );
    mCtx.strokeStyle = '#94a3b8';
    mCtx.lineWidth = 1;
    mCtx.strokeRect(
      TOWN_BOUNDS.minX * scaleX,
      TOWN_BOUNDS.minY * scaleY,
      (TOWN_BOUNDS.maxX - TOWN_BOUNDS.minX) * scaleX,
      (TOWN_BOUNDS.maxY - TOWN_BOUNDS.minY) * scaleY
    );

    // Key buildings
    for (const b of BUILDINGS) {
      if (b.type === 'house') continue;
      mCtx.fillStyle =
        b.type === 'weapon_shop' ? '#ef4444' : b.type === 'sell_shop' ? '#10b981' : '#38bdf8';
      mCtx.fillRect(b.x * scaleX, b.y * scaleY, Math.max(4, b.w * scaleX), Math.max(4, b.h * scaleY));
    }

    // Boss Altar
    mCtx.fillStyle = '#581c87';
    mCtx.beginPath();
    mCtx.arc(BOSS_ALTAR.x * scaleX, BOSS_ALTAR.y * scaleY, Math.max(4, BOSS_ALTAR.radius * scaleX), 0, Math.PI * 2);
    mCtx.fill();

    // Monsters & Boss
    for (const m of state.monsters) {
      if (m.isBoss) {
        const blink = Math.floor(timeMs / 250) % 2 === 0;
        mCtx.fillStyle = blink ? '#f59e0b' : '#e879f9';
        mCtx.fillRect(m.x * scaleX - 3, m.y * scaleY - 3, 6, 6);
      } else {
        mCtx.fillStyle = '#fb7185';
        mCtx.fillRect(m.x * scaleX - 1, m.y * scaleY - 1, 2, 2);
      }
    }

    // Player dot
    const px = state.player.x * scaleX;
    const py = state.player.y * scaleY;
    mCtx.fillStyle = '#ffffff';
    mCtx.fillRect(px - 2, py - 2, 4, 4);
    mCtx.fillStyle = '#fbbf24';
    mCtx.fillRect(px - 1, py - 1, 2, 2);
  }
}
