/**
 * Deterministic meadow layout, keyed by a stored seed + world-x (world origin is the
 * left edge of the viewport; 1 world px = PIXEL CSS px). Every tab with the same seed
 * generates the same blades and wildflowers for the overlapping x range, regardless of
 * viewport width: a wider tab just continues the pattern to the right.
 */
import { bladeGrowthTraits, hash01 } from './vary';

export interface BladeLayout {
  x: number;
  u: number;
  side: number;
  tone: number;
  phase: number;
  delay: number;
  power: number;
}

export interface WildflowerLayout {
  x: number;
  kind: number;
  u: number;
  phase: number;
}

export interface BeeLayout {
  x: number;
  vx: number;
  base: number;
  phase: number;
}

/** Build blades for a world of width `worldW`. The prefix of the array is stable as worldW grows. */
export function layoutBlades(worldW: number, seed: number): BladeLayout[] {
  const blades: BladeLayout[] = [];
  let x = 1 + ((hash01(0, seed) * 2) | 0);
  // Walk a little past the right edge so a tuft that starts just off-screen
  // can still place a left-hanging blade inside the world (keeps the prefix
  // stable as the viewport grows).
  while (x < worldW + 2) {
    const tuft = 2 + ((hash01(x, seed + 2) * 2) | 0);
    for (let k = 0; k < tuft; k++) {
      const bx = x + k - ((tuft - 1) >> 1);
      if (bx <= 0 || bx >= worldW - 1) continue;
      const u = hash01(Math.imul(bx, 13) + k, seed + 3);
      const g = bladeGrowthTraits(bx, u, seed);
      blades.push({
        x: bx,
        u,
        side: hash01(bx, seed + 4) > 0.5 ? 1 : -1,
        tone: (hash01(bx, seed + 5) * 3) | 0,
        phase: bx * 0.09 + hash01(bx, seed + 6) * 0.9,
        delay: g.delay,
        power: g.power,
      });
    }
    x += tuft + (hash01(x, seed + 7) < 0.35 ? 1 : 0);
  }
  blades.sort((a, b) => b.u - a.u);
  return blades;
}

export function layoutWildflowers(worldW: number, seed: number, every: number): WildflowerLayout[] {
  const flowers: WildflowerLayout[] = [];
  if (!(every > 0) || worldW < 8) return flowers;
  for (let i = 0, x0 = every; x0 < worldW + every; i++, x0 += every) {
    const jitter = Math.round((hash01(i, seed + 20) - 0.5) * every * 0.6);
    const x = x0 + jitter;
    if (x < 4 || x >= worldW - 4) continue;
    flowers.push({
      x,
      kind: (hash01(i, seed + 21) * 7) | 0,
      u: hash01(i, seed + 22),
      phase: hash01(i, seed + 23) * 6,
    });
  }
  return flowers;
}

export function layoutBees(worldW: number, seed: number, count: number): BeeLayout[] {
  const bees: BeeLayout[] = [];
  const w = Math.max(8, worldW);
  for (let b = 0; b < count; b++) {
    bees.push({
      x: 4 + hash01(b, seed + 30) * (w - 8),
      vx: (hash01(b, seed + 31) > 0.5 ? 1 : -1) * (0.12 + hash01(b, seed + 32) * 0.12),
      base: 0.28 + hash01(b, seed + 33) * 0.3,
      phase: hash01(b, seed + 34) * 6,
    });
  }
  return bees;
}
