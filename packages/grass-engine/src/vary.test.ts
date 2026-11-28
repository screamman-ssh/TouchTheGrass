import { describe, expect, it } from 'vitest';
import { MOW_FLOOR } from '@ttg/core';
import { bladeGrowthTraits, bladeProgress, GROWTH_CLUMP } from './vary';

const traitsAt = (x: number, u = 0.5, seed = 21) => bladeGrowthTraits(x, u, seed);

describe('per-blade growth', () => {
  it('is deterministic for the same blade identity and seed', () => {
    expect(traitsAt(14, 0.37, 11)).toEqual(traitsAt(14, 0.37, 11));
    expect(bladeProgress(0.4, traitsAt(14, 0.37, 11))).toBe(bladeProgress(0.4, traitsAt(14, 0.37, 11)));
  });

  it('is empty at 0 coverage and full at 1, for every blade', () => {
    for (let x = 0; x < 80; x += 3) {
      const t = traitsAt(x, x / 80, 7);
      expect(bladeProgress(0, t)).toBe(0);
      expect(bladeProgress(1, t)).toBe(1);
    }
  });

  it('spreads heights at mid coverage, with some blades leading and others lagging', () => {
    const mid = Array.from({ length: 192 }, (_, x) =>
      bladeProgress(0.45, traitsAt(x, 0.4 + (x % 5) * 0.1, 21)),
    );
    const lo = Math.min(...mid);
    const hi = Math.max(...mid);
    expect(lo).toBeLessThan(0.15);
    expect(hi).toBeGreaterThan(0.6);
    expect(hi - lo).toBeGreaterThan(0.45);
  });

  it('is clumpy: neighbours are closer than blades a long way apart', () => {
    const xs = Array.from({ length: 160 }, (_, i) => i);
    const progs = xs.map((x) => bladeProgress(0.4, traitsAt(x)));
    const meanAbs = (stride: number) => {
      let s = 0;
      let n = 0;
      for (let i = 0; i < progs.length - stride; i++) {
        s += Math.abs(progs[i] - progs[i + stride]);
        n++;
      }
      return s / n;
    };
    expect(meanAbs(1)).toBeLessThan(meanAbs(GROWTH_CLUMP * 4));
  });

  it('lets freshly mowed stubble sprout unevenly', () => {
    const stubble = Array.from({ length: 80 }, (_, x) => bladeProgress(MOW_FLOOR, traitsAt(x, 0.3, 21)));
    expect(stubble.some((p) => p === 0)).toBe(true);
    expect(stubble.some((p) => p > 0.05)).toBe(true);
  });
});
