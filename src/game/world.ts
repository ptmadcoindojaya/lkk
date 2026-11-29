import { BOSS_ALTAR, BUILDINGS, NPCS, TOWN_BOUNDS, WORLD_SIZE } from './data';
import type { Interactable, Tree } from './types';

// Deterministic PRNG (Mulberry32) so forest trees stay consistent across sessions
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateForestTrees(): Tree[] {
  const rng = createSeededRng(20261129);
  const trees: Tree[] = [];

  for (let i = 0; i < 140; i++) {
    const tx = 80 + rng() * (WORLD_SIZE - 160);
    const ty = 80 + rng() * (WORLD_SIZE - 160);

    const inTown =
      tx > TOWN_BOUNDS.minX - 65 &&
      tx < TOWN_BOUNDS.maxX + 65 &&
      ty > TOWN_BOUNDS.minY - 65 &&
      ty < TOWN_BOUNDS.maxY + 65;

    const onRoad = Math.abs(tx - 1100) < 75 || Math.abs(ty - 1100) < 75;
    const inBossAltar = Math.hypot(tx - BOSS_ALTAR.x, ty - BOSS_ALTAR.y) < BOSS_ALTAR.radius + 35;

    if (!inTown && !onRoad && !inBossAltar) {
      trees.push({
        x: Math.round(tx),
        y: Math.round(ty),
        radius: 14,
        variant: Math.floor(rng() * 2)
      });
    }
  }
  return trees;
}

export function isPointInTown(x: number, y: number, margin = 0): boolean {
  return (
    x > TOWN_BOUNDS.minX - margin &&
    x < TOWN_BOUNDS.maxX + margin &&
    y > TOWN_BOUNDS.minY - margin &&
    y < TOWN_BOUNDS.maxY + margin
  );
}

export function getZoneName(x: number, y: number): string {
  if (isPointInTown(x, y)) return 'Kota Eldoria';
  if (Math.hypot(x - BOSS_ALTAR.x, y - BOSS_ALTAR.y) < BOSS_ALTAR.radius + 90) {
    return 'Altar Raja Golem';
  }
  const distFromCenter = Math.hypot(x - 1100, y - 1100);
  if (distFromCenter > 880) return 'Hutan Gelap';
  return 'Hutan Monster';
}

export function checkWorldCollision(x: number, y: number, r: number, trees: Tree[]): boolean {
  // Town walls (with 4 gate openings at 1065..1135)
  const gateOpenX = x > 1065 + r && x < 1135 - r;
  const gateOpenY = y > 1065 + r && y < 1135 - r;

  // Top & Bottom wall collision
  if (!gateOpenX) {
    if (
      x + r > TOWN_BOUNDS.minX - 12 &&
      x - r < TOWN_BOUNDS.maxX + 12 &&
      ((y + r > TOWN_BOUNDS.minY - 12 && y - r < TOWN_BOUNDS.minY + 2) ||
        (y + r > TOWN_BOUNDS.maxY - 2 && y - r < TOWN_BOUNDS.maxY + 12))
    ) {
      return true;
    }
  }
  // Left & Right wall collision
  if (!gateOpenY) {
    if (
      y + r > TOWN_BOUNDS.minY - 12 &&
      y - r < TOWN_BOUNDS.maxY + 12 &&
      ((x + r > TOWN_BOUNDS.minX - 12 && x - r < TOWN_BOUNDS.minX + 2) ||
        (x + r > TOWN_BOUNDS.maxX - 2 && x - r < TOWN_BOUNDS.maxX + 12))
    ) {
      return true;
    }
  }

  for (const b of BUILDINGS) {
    if (x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h) {
      return true;
    }
  }
  for (const t of trees) {
    if (Math.hypot(x - t.x, y - t.y) < r + t.radius * 0.7) {
      return true;
    }
  }
  // Central town well collision
  if (x + r > 1084 && x - r < 1116 && y + r > 995 && y - r < 1015) {
    return true;
  }
  return false;
}

export function findNearbyInteractable(px: number, py: number): Interactable | null {
  for (const b of BUILDINGS) {
    if (b.type === 'house') continue;
    const d = Math.hypot(px - b.doorX, py - b.doorY);
    if (d < 44) {
      return { kind: 'building', data: b };
    }
  }
  for (const n of NPCS) {
    const d = Math.hypot(px - n.x, py - n.y);
    if (d < 38) {
      return { kind: 'npc', data: n };
    }
  }
  return null;
}
