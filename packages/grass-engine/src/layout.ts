import {
  MEADOW_PATCHES,
  SECONDARY_GRASS_HABITAT,
  WILDFLOWER_HABITAT,
  habitatAtWorldX,
  hash01,
  smoothNoise1d,
  type MeadowEcology,
} from '@ttg/core';
import { GRASS_RECIPES, SECONDARY_GRASS_KINDS, type GrassKind } from './plants';
import { bladeGrowthTraits } from './vary';

export const MIN_FLOWER_DIST = 4;
const PATCH_WORLD_W = 32;

export interface BladeLayout {
  x: number;
  u: number;
  side: number;
  tone: number;
  phase: number;
  delay: number;
  power: number;
  kind: GrassKind;
  heightScale: number;
  curve: number;
  variant: number;
}

export interface WildflowerLayout {
  x: number;
  kind: number;
  u: number;
  phase: number;
  heightScale: number;
  curve: number;
  side: number;
  variant: number;
  branch: number;
}

export interface BeeLayout {
  x: number;
  vx: number;
  base: number;
  phase: number;
}

/** Smooth 0..1 density field producing dense patches, sparse zones, and small clearings. */
export function densityAt(worldX: number, seed: number): number {
  const broad = smoothNoise1d(worldX, 44, seed + 307);
  const fine = smoothNoise1d(worldX, 17, seed + 313);
  return broad * 0.68 + fine * 0.32;
}

function patchIndexAt(worldX: number): number {
  const p = Math.floor(worldX / PATCH_WORLD_W);
  if (p < 0) return 0;
  return p >= MEADOW_PATCHES ? MEADOW_PATCHES - 1 : p;
}

function pickLocalSpecies(habitat: number, prefs: readonly number[], roll: number): number {
  let best = 0;
  let total = 0;
  const weights: number[] = [];
  for (let i = 0; i < prefs.length; i++) {
    const w = Math.max(0.05, 1 - Math.abs(prefs[i] - habitat) * 1.7);
    weights.push(w);
    total += w;
  }
  let target = roll * total;
  for (let i = 0; i < weights.length; i++) {
    target -= weights[i];
    if (target <= 0) {
      best = i;
      break;
    }
  }
  return best;
}

function pickGrassKind(
  bx: number,
  seed: number,
  density: number,
  habitat: number,
  ecology?: MeadowEcology,
): GrassKind {
  const p = patchIndexAt(bx);
  const reg = ecology?.regrowth[p] ?? 0;
  const salt = seed + reg * 29;
  const roll = hash01(bx, salt + 41);

  if (density < 0.24) return roll < 0.55 ? 'moss' : 'meadow';
  if (roll < 0.52) return 'meadow';

  const domIdx =
    ecology?.grassSpecies[p] ?? pickLocalSpecies(habitat, SECONDARY_GRASS_HABITAT, hash01(p, seed + 509));
  if (roll < 0.8) return SECONDARY_GRASS_KINDS[domIdx % SECONDARY_GRASS_KINDS.length];

  const altIdx = pickLocalSpecies(habitat, SECONDARY_GRASS_HABITAT, hash01(bx, salt + 47));
  return SECONDARY_GRASS_KINDS[altIdx % SECONDARY_GRASS_KINDS.length];
}

/** Build prefix-stable blades and ground cover across worldW using noise patches and ecology. */
export function layoutBlades(worldW: number, seed: number, ecology?: MeadowEcology): BladeLayout[] {
  const blades: BladeLayout[] = [];
  let x = 1 + ((hash01(0, seed) * 2) | 0);
  while (x < worldW + 2) {
    const density = densityAt(x, seed);
    const clearing = density < 0.17;
    const tuft = clearing ? 1 : 2 + ((hash01(x, seed + 2) * (density > 0.62 ? 2.6 : 1.9)) | 0);

    for (let k = 0; k < tuft; k++) {
      const bx = x + k - ((tuft - 1) >> 1);
      if (bx <= 0 || bx >= worldW - 1) continue;
      const keepRoll = hash01(Math.imul(bx, 7) + k, seed + 11);
      if (clearing && keepRoll > 0.45) continue;
      if (!clearing && density < 0.35 && keepRoll > 0.72) continue;

      const p = patchIndexAt(bx);
      const reg = ecology?.regrowth[p] ?? 0;
      const salt = seed + reg * 29;
      const habitat = habitatAtWorldX(bx, seed);
      const kind = pickGrassKind(bx, seed, density, habitat, ecology);
      const recipe = GRASS_RECIPES[kind];

      const u = hash01(Math.imul(bx, 13) + k, salt + 3);
      const g = bladeGrowthTraits(bx, u, seed);
      const side = hash01(bx, salt + 4) > 0.5 ? 1 : -1;
      const baseTone = (hash01(bx, salt + 5) * 3) | 0;
      const tone = recipe.toneBias !== undefined && hash01(bx, salt + 8) < 0.65 ? recipe.toneBias : baseTone;
      const heightScale =
        recipe.minScale + hash01(Math.imul(bx, 19) + k, salt + 9) * (recipe.maxScale - recipe.minScale);
      const curve = recipe.curve * (0.7 + hash01(bx, salt + 12) * 0.6);

      blades.push({
        x: bx,
        u,
        side,
        tone,
        phase: bx * 0.09 + hash01(bx, seed + 6) * 0.9,
        delay: g.delay,
        power: g.power,
        kind,
        heightScale,
        curve,
        variant: (hash01(bx, salt + 14) * 2) | 0,
      });
    }

    const gap = clearing ? 2 : density < 0.34 ? 1 : hash01(x, seed + 7) < 0.38 ? 1 : 0;
    x += tuft + gap;
  }
  blades.sort((a, b) => b.u - a.u);
  return blades;
}

/** Build prefix-stable wildflower clusters (2-5) and isolated blooms with non-overlapping spacing. */
export function layoutWildflowers(
  worldW: number,
  seed: number,
  every: number,
  ecology?: MeadowEcology,
): WildflowerLayout[] {
  const flowers: WildflowerLayout[] = [];
  if (!(every > 0) || worldW < 8) return flowers;

  const cellW = Math.max(20, Math.round(every * 1.2));
  const maxCell = Math.ceil((worldW + cellW) / cellW);
  const occupied: number[] = [];

  const fitsDistance = (x: number) => {
    for (let i = occupied.length - 1; i >= 0; i--) {
      if (Math.abs(occupied[i] - x) < MIN_FLOWER_DIST) return false;
      if (occupied[i] < x - cellW * 2) break;
    }
    return true;
  };

  for (let cell = 0; cell < maxCell; cell++) {
    const baseCenter = cell * cellW + Math.round(cellW * (0.2 + hash01(cell, seed + 20) * 0.6));
    const density = densityAt(baseCenter, seed);
    if (density < 0.2) continue;

    const p = patchIndexAt(baseCenter);
    const reg = ecology?.regrowth[p] ?? 0;
    const salt = seed + reg * 31;
    const modeRoll = hash01(cell, salt + 21);
    if (modeRoll < 0.16) continue;

    const isolated = modeRoll < 0.36;
    const count = isolated ? 1 : 2 + Math.floor(hash01(cell, salt + 22) * 4);
    const habitat = habitatAtWorldX(baseCenter, seed);
    const domKind =
      ecology?.flowerSpecies[p] ?? pickLocalSpecies(habitat, WILDFLOWER_HABITAT, hash01(p, seed + 501));

    const candidates: number[] = [];
    for (let k = 0; k < count; k++) {
      const spread = isolated
        ? 0
        : Math.round((hash01(cell * 11 + k, salt + 24) - 0.5) * Math.min(22, cellW * 0.72));
      candidates.push(baseCenter + spread);
    }
    candidates.sort((a, b) => a - b);

    for (let k = 0; k < candidates.length; k++) {
      const x = candidates[k];
      if (x < 4 || x >= worldW - 4) continue;
      if (!fitsDistance(x)) continue;
      occupied.push(x);

      const companion = !isolated && hash01(cell * 13 + k, salt + 25) < 0.18;
      const kind = companion ? pickLocalSpecies(habitat, WILDFLOWER_HABITAT, hash01(x, salt + 26)) : domKind;
      const u = hash01(cell * 17 + k, salt + 27);
      const side = hash01(x, salt + 28) > 0.5 ? 1 : -1;
      const variant = (hash01(x, salt + 29) * 2) | 0;
      const branch = hash01(x, salt + 30);

      flowers.push({
        x,
        kind,
        u,
        phase: hash01(x, seed + 23) * 6,
        heightScale: 0.72 + hash01(x, salt + 31) * 0.56,
        curve: 0.65 + hash01(x, salt + 32) * 0.7,
        side,
        variant,
        branch,
      });
    }
  }

  return flowers;
}

/** Build deterministic roaming bees for the meadow. */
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
