import { ANIMAL_KINDS } from '@ttg/core';
import { describe, expect, it } from 'vitest';
import { ANIMAL_PALETTE, ANIMAL_SPRITES, type AnimalFrame } from './animal-sprites';
import { TOOL_META, TOOL_PALETTE, TOOL_SPRITES, UI_PALETTE, UI_SPRITES } from './sprite-data';

describe('tool sprites', () => {
  const expected: Record<string, number> = {
    scissors: 4,
    hand: 4,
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
    expect(TOOL_SPRITES.can).toBeUndefined();
    expect(TOOL_SPRITES.seed).toBeUndefined();
  });

  it('maps every non-transparent tool pixel to a valid palette color', () => {
    const hex = /^#[0-9a-f]{6}$/i;
    for (const [name, frames] of Object.entries(TOOL_SPRITES)) {
      for (const grid of frames) {
        for (const row of grid) {
          for (const ch of row) {
            if (ch === '.') continue;
            expect(TOOL_PALETTE[ch], `missing TOOL_PALETTE[${ch}] in ${name}`).toMatch(hex);
          }
        }
      }
    }
  });

  it('keeps UI sprites intact and drops removed flower/watering sprites', () => {
    expect(UI_SPRITES.tuft.length).toBeGreaterThan(0);
    expect(Object.keys(UI_PALETTE).length).toBeGreaterThan(0);
    expect(UI_SPRITES.canTilt).toBeUndefined();
    expect(UI_SPRITES['plant-bloom']).toBeUndefined();
  });
});

describe('animal sprites', () => {
  const frames: Exclude<AnimalFrame, 'peck' | 'nibble'>[] = ['egg', 'idle', 'blink', 'move', 'action'];

  it('defines all seven animals with egg and four animation frames', () => {
    const hex = /^#[0-9a-f]{6}$/i;
    expect(Object.keys(ANIMAL_SPRITES)).toEqual([...ANIMAL_KINDS]);
    for (const kind of ANIMAL_KINDS) {
      for (const frame of frames) {
        const grid = ANIMAL_SPRITES[kind][frame];
        const w = grid[0].length;
        if (frame === 'egg') {
          expect([w, grid.length]).toEqual([4, 5]);
        } else {
          const longest = Math.max(w, grid.length);
          expect(longest).toBeGreaterThanOrEqual(6);
          expect(longest).toBeLessThanOrEqual(10);
        }
        for (const row of grid) {
          expect(row.length).toBe(w);
          for (const ch of row) {
            if (ch === '.') continue;
            expect(ANIMAL_PALETTE[ch], `missing ANIMAL_PALETTE[${ch}] in ${kind}:${frame}`).toMatch(hex);
          }
        }
      }
    }
  });
  it('keeps every animation frame distinct from the idle pose', () => {
    for (const kind of ANIMAL_KINDS) {
      for (const frame of ['blink', 'move', 'action'] as const) {
        expect(ANIMAL_SPRITES[kind][frame]).not.toEqual(ANIMAL_SPRITES[kind].idle);
      }
    }
  });
});
