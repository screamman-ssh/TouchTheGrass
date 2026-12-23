import { describe, expect, it } from 'vitest';
import { TOOL_META, TOOL_PALETTE, TOOL_SPRITES, UI_PALETTE, UI_SPRITES } from './sprite-data';

describe('tool sprites', () => {
  const expected: Record<string, number> = {
    scissors: 4,
    hand: 4,
    can: 4,
    off: 1,
  };

  it('provides 32x32 tool sprites with expected frame counts and metadata', () => {
    for (const [name, count] of Object.entries(expected)) {
      const frames = TOOL_SPRITES[name];
      const meta = TOOL_META[name];
      expect(frames).toHaveLength(count);
      expect(meta.w).toBe(32);
      expect(meta.h).toBe(32);
      expect(meta.frames).toHaveLength(count);
      expect(meta.hotspot).toBeDefined();
      const [hx, hy] = meta.hotspot!;
      expect(hx).toBeGreaterThanOrEqual(0);
      expect(hx).toBeLessThan(32);
      expect(hy).toBeGreaterThanOrEqual(0);
      expect(hy).toBeLessThan(32);

      for (const grid of frames) {
        expect(grid).toHaveLength(32);
        for (const row of grid) {
          expect(row).toHaveLength(32);
        }
      }
    }
  });

  it('maps every non-transparent tool pixel to a valid palette color', () => {
    const hex = /^#[0-9a-f]{6}$/i;
    for (const [name, frames] of Object.entries(TOOL_SPRITES)) {
      const allowDynamic = name === 'seed' || name === 'seedDrop';
      for (const grid of frames) {
        for (const row of grid) {
          for (const ch of row) {
            if (ch === '.') continue;
            if (allowDynamic && (ch === 'P' || ch === 'C')) continue;
            expect(TOOL_PALETTE[ch], `missing TOOL_PALETTE[${ch}] in ${name}`).toMatch(hex);
          }
        }
      }
    }
  });

  it('keeps non-tool and UI sprites untouched', () => {
    expect(TOOL_SPRITES.seed[0]).toHaveLength(8);
    expect(TOOL_SPRITES.seed[0][0]).toHaveLength(8);
    expect(TOOL_META.seed.w).toBe(8);
    expect(TOOL_META.seed.h).toBe(8);
    expect(UI_SPRITES.tuft.length).toBeGreaterThan(0);
    expect(Object.keys(UI_PALETTE).length).toBeGreaterThan(0);
  });
});
