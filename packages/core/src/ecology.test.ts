import { describe, expect, it } from 'vitest';
import {
  ECOLOGY_SPREAD_INTERVAL_MS,
  MAX_SPECIES_PATCHES,
  MEADOW_PATCHES,
  disturbEcology,
  initialEcology,
  normalizeEcology,
  spreadEcology,
} from './ecology';
import { defaultState, normalize, reduce, tick } from './state';
import { GRASS_COLUMNS, MINUTE } from './constants';

const T0 = Date.UTC(2026, 11, 27, 10, 0, 0);

describe('meadow ecology', () => {
  it('initialEcology is deterministic per seed and respects species caps', () => {
    const a = initialEcology(42, T0);
    const b = initialEcology(42, T0);
    const c = initialEcology(99, T0);
    expect(a).toEqual(b);
    expect(a.flowerSpecies).not.toEqual(c.flowerSpecies);
    expect(a.flowerSpecies.length).toBe(MEADOW_PATCHES);
    expect(a.grassSpecies.length).toBe(MEADOW_PATCHES);

    const counts = new Map<number, number>();
    for (const s of a.flowerSpecies) counts.set(s, (counts.get(s) ?? 0) + 1);
    for (const n of counts.values()) expect(n).toBeLessThanOrEqual(MAX_SPECIES_PATCHES);
  });

  it('normalize migrates legacy state missing ecology cleanly', () => {
    const legacy = defaultState(T0);
    const raw = {
      ...legacy,
      grassState: {
        columns: legacy.grassState.columns,
        updatedAt: legacy.grassState.updatedAt,
        seed: legacy.grassState.seed,
      },
    };
    const restored = normalize(raw, T0);
    expect(restored.grassState.ecology).toBeDefined();
    expect(restored.grassState.ecology?.flowerSpecies.length).toBe(MEADOW_PATCHES);
    expect(normalizeEcology(undefined, 7, T0)).toEqual(initialEcology(7, T0));
  });

  it('disturbEcology updates regrowth only when a patch drops from tall to low', () => {
    const seed = 42;
    const eco = initialEcology(seed, T0);
    const tall = new Array(GRASS_COLUMNS).fill(0.8);
    const trimmed = tall.slice();
    for (let i = 0; i < 16; i++) trimmed[i] = 0.5;
    expect(disturbEcology(eco, tall, trimmed, seed)).toBe(eco);

    const pulled = tall.slice();
    for (let i = 0; i < 16; i++) pulled[i] = 0;
    const next = disturbEcology(eco, tall, pulled, seed);
    expect(next).not.toBe(eco);
    expect(next.regrowth[0]).toBe(1);
    expect(next.regrowth[1]).toBe(0);
  });

  it('spreadEcology updates infrequently and bounds monoculture over many steps', () => {
    const seed = 17;
    let eco = initialEcology(seed, T0);
    const cols = new Array(GRASS_COLUMNS).fill(0.7);

    expect(spreadEcology(eco, cols, seed, T0 + 5 * MINUTE)).toBe(eco);

    const bare = new Array(GRASS_COLUMNS).fill(0.05);
    expect(spreadEcology(eco, bare, seed, T0 + ECOLOGY_SPREAD_INTERVAL_MS)).toBe(eco);

    let now = T0;
    for (let i = 0; i < 80; i++) {
      now += ECOLOGY_SPREAD_INTERVAL_MS;
      eco = spreadEcology(eco, cols, seed, now);
    }
    expect(eco.steps).toBe(80);

    const flowerCounts = new Map<number, number>();
    for (const s of eco.flowerSpecies) flowerCounts.set(s, (flowerCounts.get(s) ?? 0) + 1);
    for (const n of flowerCounts.values()) expect(n).toBeLessThanOrEqual(MAX_SPECIES_PATCHES);

    const grassCounts = new Map<number, number>();
    for (const s of eco.grassSpecies) grassCounts.set(s, (grassCounts.get(s) ?? 0) + 1);
    for (const n of grassCounts.values()) expect(n).toBeLessThanOrEqual(MAX_SPECIES_PATCHES);
  });

  it('pull and tick update wild ecology without touching planted flowers', () => {
    let s = defaultState(T0);
    s = {
      ...s,
      grassState: { ...s.grassState, columns: new Array(GRASS_COLUMNS).fill(0.85) },
      garden: {
        ...s.garden,
        seeds: { ...s.garden.seeds, poppy: 1 },
      },
    };
    s = reduce(s, { type: 'plant', plotId: 0, kind: 'poppy' }, T0);
    const plantedBefore = s.garden.plots[0];

    s = reduce(s, { type: 'pull', center: 80, radius: 80 }, T0 + 1000);
    expect(s.grassState.ecology?.regrowth[0]).toBe(1);
    expect(s.garden.plots[0]).toEqual(plantedBefore);

    const later = tick(s, T0 + 2 * MINUTE);
    expect(later.garden.plots[0]).toEqual(plantedBefore);
  });
});
