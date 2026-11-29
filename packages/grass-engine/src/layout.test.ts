import { describe, expect, it } from 'vitest';
import { layoutBees, layoutBlades, layoutWildflowers } from './layout';

describe('deterministic meadow layout', () => {
  it('a wider world keeps the same blades on the shared left span', () => {
    const seed = 42;
    const narrow = layoutBlades(80, seed);
    const wide = layoutBlades(200, seed);
    const leftWide = wide.filter((b) => b.x < 79);
    const byKey = (b: (typeof narrow)[0]) =>
      `${b.x}:${b.u.toFixed(6)}:${b.side}:${b.tone}:${b.delay.toFixed(5)}:${b.power.toFixed(5)}`;
    const n = new Set(narrow.filter((b) => b.x < 79).map(byKey));
    const w = new Set(leftWide.map(byKey));
    expect(w).toEqual(n);
    expect(wide.length).toBeGreaterThan(narrow.length);

    const fn = layoutWildflowers(80, seed, 20).filter((f) => f.x < 75);
    const fw = layoutWildflowers(200, seed, 20).filter((f) => f.x < 75);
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
});
