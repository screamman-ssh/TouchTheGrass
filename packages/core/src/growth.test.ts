import { describe, expect, it } from 'vitest';
import { MINUTE } from './constants';
import { coverage, emptyColumns, growColumns, mowRange, openTimeFromGap, pullPatch } from './growth';
import { defaultState, tick } from './state';

describe('growth', () => {
  it('grows linearly to full cover in growthMinutesToFull of open time', () => {
    const c = growColumns(emptyColumns(10), 20 * MINUTE, 40);
    expect(coverage(c)).toBeCloseTo(0.5);
    expect(coverage(growColumns(c, 60 * MINUTE, 40))).toBe(1);
  });

  it('counts short gaps as open time and long gaps (closed / asleep) as away time', () => {
    expect(openTimeFromGap(30_000)).toEqual({ openMs: 30_000, awayMs: 0 });
    expect(openTimeFromGap(10 * MINUTE)).toEqual({ openMs: 0, awayMs: 10 * MINUTE });
    expect(openTimeFromGap(-5)).toEqual({ openMs: 0, awayMs: 0 });
  });

  it('freezes grass while the browser is closed and resumes from the same height', () => {
    const t0 = new Date(2026, 10, 28, 9, 0).getTime();
    let s = defaultState(t0);
    for (let i = 1; i <= 20; i++) s = tick(s, t0 + i * 30_000); // 10 minutes open
    const before = coverage(s.grassState.columns);
    expect(before).toBeCloseTo(10 / 40);
    // browser closed for 8 hours, then opened again
    const reopened = tick(s, t0 + 10 * MINUTE + 8 * 60 * MINUTE, true);
    expect(coverage(reopened.grassState.columns)).toBeCloseTo(before);
    const later = tick(reopened, reopened.meta.lastTickAt + 30_000);
    expect(coverage(later.grassState.columns)).toBeGreaterThan(before);
  });

  it('scissors lower a vertical band, the hand clears a patch', () => {
    const full = new Array(100).fill(1);
    const mown = mowRange(full, 0.1, 0.2);
    expect(mown[15]).toBeLessThan(0.1);
    expect(mown[50]).toBe(1);
    const pulled = pullPatch(full, 0.5, 0.03);
    expect(pulled[50]).toBe(0);
    expect(pulled[10]).toBe(1);
  });
});
