import { describe, expect, it } from 'vitest';
import { WILDFLOWER_KINDS, grassTopPixels, wildflowerHeadPixels } from './plants';

describe('parametric plant shapes and caching', () => {
  it('returns cached distinct pixel heads for all 14 wildflower species', () => {
    const signatures = new Set<string>();
    for (let k = 0; k < WILDFLOWER_KINDS.length; k++) {
      const a = wildflowerHeadPixels(k, 0);
      const b = wildflowerHeadPixels(k, 0);
      expect(a).toBe(b);
      expect(a.length).toBeGreaterThanOrEqual(4);
      const sig = a.map((p) => p.dx + ',' + p.dy + ':' + p.c.join(',')).join('|');
      signatures.add(sig);
    }
    expect(signatures.size).toBe(WILDFLOWER_KINDS.length);
  });

  it('caches specialized grass top accents', () => {
    for (const kind of ['reed', 'foxtail', 'wildOats'] as const) {
      const a = grassTopPixels(kind, 1);
      const b = grassTopPixels(kind, 1);
      expect(a).toBe(b);
      expect(a.length).toBeGreaterThan(0);
    }
  });
});
