import { describe, expect, it } from 'vitest';
import { initialEcology } from '@ttg/core';
import { MIN_FLOWER_DIST, densityAt, layoutBees, layoutBlades, layoutWildflowers } from './layout';

describe('deterministic meadow layout', () => {
  it('a wider world keeps the same blades on the shared left span', () => {
    const seed = 42;
    const eco = initialEcology(seed, 1000);
    const narrow = layoutBlades(80, seed, eco);
    const wide = layoutBlades(200, seed, eco);
    const leftWide = wide.filter((b) => b.x < 79);
    const byKey = (b: (typeof narrow)[0]) =>
      `${b.x}:${b.u.toFixed(6)}:${b.side}:${b.tone}:${b.kind}:${b.delay.toFixed(5)}:${b.power.toFixed(5)}`;
    const n = new Set(narrow.filter((b) => b.x < 79).map(byKey));
    const w = new Set(leftWide.map(byKey));
    expect(w).toEqual(n);
    expect(wide.length).toBeGreaterThan(narrow.length);

    const fn = layoutWildflowers(80, seed, 20, eco).filter((f) => f.x < 75);
    const fw = layoutWildflowers(200, seed, 20, eco).filter((f) => f.x < 75);
    expect(fw).toEqual(fn);
  });

  it('two instances with the same seed and width produce identical layouts', () => {
    expect(layoutBlades(120, 7)).toEqual(layoutBlades(120, 7));
    expect(layoutWildflowers(200, 7, 30)).toEqual(layoutWildflowers(200, 7, 30));
    expect(layoutBees(200, 7, 2)).toEqual(layoutBees(200, 7, 2));
  });

  it('a different seed changes the layout', () => {
    const a = layoutBlades(80, 1).map((b) => b.x + b.u);
    const b = layoutBlades(80, 2).map((x) => x.x + x.u);
    expect(a).not.toEqual(b);
  });

  it('enforces minimum spacing between wildflowers and creates diverse species', () => {
    const seed = 42;
    const eco = initialEcology(seed, 1000);
    const flowers = layoutWildflowers(400, seed, 24, eco);
    expect(flowers.length).toBeGreaterThan(8);
    for (let i = 1; i < flowers.length; i++) {
      expect(flowers[i].x - flowers[i - 1].x).toBeGreaterThanOrEqual(MIN_FLOWER_DIST);
    }
    const kinds = new Set(flowers.map((f) => f.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(4);
  });

  it('keeps meadow grass most common while mixing secondary species and clearings', () => {
    const seed = 42;
    const eco = initialEcology(seed, 1000);
    const blades = layoutBlades(400, seed, eco);
    const counts = new Map<string, number>();
    for (const b of blades) counts.set(b.kind, (counts.get(b.kind) ?? 0) + 1);
    expect(counts.size).toBeGreaterThanOrEqual(5);
    const meadowCount = counts.get('meadow') ?? 0;
    for (const [k, n] of counts) {
      if (k !== 'meadow') expect(meadowCount).toBeGreaterThan(n);
    }
    const densities = Array.from({ length: 40 }, (_, i) => densityAt(i * 10, seed));
    expect(Math.max(...densities) - Math.min(...densities)).toBeGreaterThan(0.25);
  });

  it('shifting ecology regrowth changes only the affected patch', () => {
    const seed = 42;
    const eco1 = initialEcology(seed, 1000);
    const eco2 = {
      ...eco1,
      regrowth: eco1.regrowth.map((r, i) => (i === 0 ? r + 1 : r)),
      flowerSpecies: eco1.flowerSpecies.map((s, i) => (i === 0 ? (s + 3) % 14 : s)),
    };
    const b1 = layoutBlades(128, seed, eco1);
    const b2 = layoutBlades(128, seed, eco2);
    expect(b1.filter((b) => b.x >= 64)).toEqual(b2.filter((b) => b.x >= 64));
    expect(b1.filter((b) => b.x < 32)).not.toEqual(b2.filter((b) => b.x < 32));
  });
});
