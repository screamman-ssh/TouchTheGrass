import { GRASS_COLUMNS, MINUTE } from './constants';
import type { MeadowEcology } from './types';

export const MEADOW_PATCHES = 24;
export const PATCH_COLUMNS = GRASS_COLUMNS / MEADOW_PATCHES;
export const ECOLOGY_SPREAD_INTERVAL_MS = 10 * MINUTE;
export const MAX_SPECIES_PATCHES = 5;
export const WILDFLOWER_SPECIES_COUNT = 14;
export const SECONDARY_GRASS_COUNT = 7;

/** Preferred habitat (0 = dry/sunny, 0.5 = neutral, 1 = damp/lush) per wildflower species. */
export const WILDFLOWER_HABITAT = [
  0.25, 0.22, 0.52, 0.55, 0.42, 0.38, 0.58, 0.48, 0.84, 0.18, 0.28, 0.74, 0.2, 0.82,
] as const;

/** Preferred habitat per secondary grass species (fescue, foxtail, wildOats, sedge, reed, fern, moss). */
export const SECONDARY_GRASS_HABITAT = [0.22, 0.45, 0.25, 0.55, 0.86, 0.78, 0.72] as const;

/** Deterministic 0..1 hash for an integer (x, salt) pair. */
export function hash01(x: number, salt: number): number {
  let n = Math.imul((x + 1) ^ (salt * 131), 374761393);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 1D value noise in 0..1 using Hermite interpolation. */
export function smoothNoise1d(x: number, period: number, seed: number): number {
  const scaled = x / period;
  const i = Math.floor(scaled);
  const f = scaled - i;
  const u = f * f * (3 - 2 * f);
  const a = hash01(i, seed);
  const b = hash01(i + 1, seed);
  return a + (b - a) * u;
}

/** Habitat moisture value (0..1) at a world-x coordinate (1 world px = 5 CSS px). */
export function habitatAtWorldX(worldX: number, seed: number): number {
  const n1 = smoothNoise1d(worldX, 54, seed + 401);
  const n2 = smoothNoise1d(worldX, 22, seed + 409);
  const raw = n1 * 0.68 + n2 * 0.32;
  const stretched = (raw - 0.18) / 0.64;
  return stretched < 0 ? 0 : stretched > 1 ? 1 : stretched;
}

/** Habitat value at the center of an ecological patch (32 world px per patch). */
export function habitatAtPatch(patch: number, seed: number): number {
  return habitatAtWorldX(patch * 32 + 16, seed);
}

function patchMean(columns: number[], patch: number): number {
  const start = patch * PATCH_COLUMNS;
  const end = Math.min(columns.length, start + PATCH_COLUMNS);
  if (end <= start) return 0;
  let sum = 0;
  for (let i = start; i < end; i++) sum += columns[i];
  return sum / (end - start);
}

function countSpecies(arr: number[], species: number): number {
  let n = 0;
  for (const s of arr) if (s === species) n++;
  return n;
}

function pickHabitatSpecies(
  habitat: number,
  prefs: readonly number[],
  current: number[],
  roll: number,
): number {
  const scored: { species: number; weight: number }[] = [];
  let total = 0;
  for (let s = 0; s < prefs.length; s++) {
    if (countSpecies(current, s) >= MAX_SPECIES_PATCHES) continue;
    const dist = Math.abs(prefs[s] - habitat);
    const weight = Math.max(0.05, 1 - dist * 1.6);
    scored.push({ species: s, weight });
    total += weight;
  }
  if (!scored.length) return Math.floor(roll * prefs.length) % prefs.length;
  let pick = roll * total;
  for (const item of scored) {
    pick -= item.weight;
    if (pick <= 0) return item.species;
  }
  return scored[scored.length - 1].species;
}

/** Create deterministic initial ecological patch assignments for a meadow seed. */
export function initialEcology(seed: number, now: number): MeadowEcology {
  const flowerSpecies: number[] = [];
  const grassSpecies: number[] = [];
  const regrowth: number[] = [];
  for (let p = 0; p < MEADOW_PATCHES; p++) {
    const hab = habitatAtPatch(p, seed);
    flowerSpecies.push(pickHabitatSpecies(hab, WILDFLOWER_HABITAT, flowerSpecies, hash01(p, seed + 501)));
    grassSpecies.push(pickHabitatSpecies(hab, SECONDARY_GRASS_HABITAT, grassSpecies, hash01(p, seed + 509)));
    regrowth.push(0);
  }
  return { flowerSpecies, grassSpecies, regrowth, steps: 0, lastSpreadAt: now };
}

/** Restore or migrate a stored ecology snapshot into a valid fixed-length structure. */
export function normalizeEcology(
  raw: Partial<MeadowEcology> | undefined,
  seed: number,
  now: number,
): MeadowEcology {
  const base = initialEcology(seed, now);
  if (!raw) return base;
  const fixArr = (src: unknown, max: number, fallback: number[]) =>
    Array.from({ length: MEADOW_PATCHES }, (_, i) => {
      const v = Array.isArray(src) ? Number(src[i]) : NaN;
      return Number.isInteger(v) && v >= 0 && v < max ? v : fallback[i];
    });
  return {
    flowerSpecies: fixArr(raw.flowerSpecies, WILDFLOWER_SPECIES_COUNT, base.flowerSpecies),
    grassSpecies: fixArr(raw.grassSpecies, SECONDARY_GRASS_COUNT, base.grassSpecies),
    regrowth: fixArr(raw.regrowth, 256, base.regrowth),
    steps:
      typeof raw.steps === 'number' && Number.isFinite(raw.steps) && raw.steps >= 0
        ? Math.floor(raw.steps)
        : 0,
    lastSpreadAt:
      typeof raw.lastSpreadAt === 'number' && Number.isFinite(raw.lastSpreadAt) ? raw.lastSpreadAt : now,
  };
}

/** Record cuts or pulls that cleared a patch so regrowth brings a fresh local species mix. */
export function disturbEcology(
  ecology: MeadowEcology,
  prevColumns: number[],
  nextColumns: number[],
  seed: number,
): MeadowEcology {
  let changed = false;
  const flowerSpecies = ecology.flowerSpecies.slice();
  const grassSpecies = ecology.grassSpecies.slice();
  const regrowth = ecology.regrowth.slice();

  for (let p = 0; p < MEADOW_PATCHES; p++) {
    const before = patchMean(prevColumns, p);
    const after = patchMean(nextColumns, p);
    if (before < 0.2 || after > 0.12) continue;
    changed = true;
    const gen = (regrowth[p] + 1) & 255;
    regrowth[p] = gen;
    const hab = habitatAtPatch(p, seed);
    const salt = seed + gen * 37 + p * 13;
    flowerSpecies[p] = pickHabitatSpecies(hab, WILDFLOWER_HABITAT, flowerSpecies, hash01(p, salt + 601));
    grassSpecies[p] = pickHabitatSpecies(hab, SECONDARY_GRASS_HABITAT, grassSpecies, hash01(p, salt + 607));
  }

  return changed ? { ...ecology, flowerSpecies, grassSpecies, regrowth } : ecology;
}

/** Gently spread species into neighboring patches on an infrequent, bounded schedule. */
export function spreadEcology(
  ecology: MeadowEcology,
  columns: number[],
  seed: number,
  now: number,
): MeadowEcology {
  if (now - ecology.lastSpreadAt < ECOLOGY_SPREAD_INTERVAL_MS) return ecology;
  let totalCov = 0;
  for (const c of columns) totalCov += c;
  if (!columns.length || totalCov / columns.length < 0.15) return ecology;

  const nextStep = ecology.steps + 1;
  const flowerSpecies = ecology.flowerSpecies.slice();
  const grassSpecies = ecology.grassSpecies.slice();
  const salt = seed + nextStep * 97;

  for (let attempt = 0; attempt < 2; attempt++) {
    const target = Math.floor(hash01(attempt, salt + 701) * MEADOW_PATCHES);
    const dir = hash01(attempt, salt + 709) < 0.5 ? -1 : 1;
    const src = target + dir;
    if (src < 0 || src >= MEADOW_PATCHES) continue;
    if (patchMean(columns, src) < 0.25) continue;

    const hab = habitatAtPatch(target, seed);
    const spreadFlower = hash01(attempt, salt + 719) < 0.6;
    if (spreadFlower) {
      const candidate = flowerSpecies[src];
      const fits = Math.abs(WILDFLOWER_HABITAT[candidate] - hab) <= 0.42;
      if (
        fits &&
        flowerSpecies[target] !== candidate &&
        countSpecies(flowerSpecies, candidate) < MAX_SPECIES_PATCHES
      ) {
        flowerSpecies[target] = candidate;
      }
    } else {
      const candidate = grassSpecies[src];
      const fits = Math.abs(SECONDARY_GRASS_HABITAT[candidate] - hab) <= 0.42;
      if (
        fits &&
        grassSpecies[target] !== candidate &&
        countSpecies(grassSpecies, candidate) < MAX_SPECIES_PATCHES
      ) {
        grassSpecies[target] = candidate;
      }
    }
  }

  return {
    ...ecology,
    flowerSpecies,
    grassSpecies,
    steps: nextStep,
    lastSpreadAt: now,
  };
}
