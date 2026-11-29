import { describe, expect, it } from 'vitest';
import { MINUTE } from './constants';
import {
  coverage,
  emptyColumns,
  growColumns,
  heightFromWorldY,
  mowRange,
  openTimeFromGap,
  pullPatch,
} from './growth';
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

  it('cuts columns to the stroke height and leaves shorter ones alone', () => {
    const cols = new Array(10).fill(0.8);
    const mid = mowRange(cols, 0.2, 0.6, 0.4);
    expect(mid[0]).toBe(0.8);
    expect(mid[4]).toBeCloseTo(0.4);
    expect(mid[9]).toBe(0.8);
    const high = mowRange(cols, 0, 1, 0.9);
    expect(high.every((h) => h === 0.8)).toBe(true);
    const low = mowRange(cols, 0, 1, 0.1);
    expect(low.every((h) => h === 0.1)).toBe(true);
  });

  it('maps a cut Y from the dirt (0) up to the top of the canvas (1)', () => {
    const H = 100;
    const dirt = 2;
    expect(heightFromWorldY(H, H, dirt)).toBe(0);
    expect(heightFromWorldY(H - dirt, H, dirt)).toBe(0);
    expect(heightFromWorldY(0, H, dirt)).toBe(1);
    expect(heightFromWorldY((H - dirt) / 2, H, dirt)).toBeCloseTo(0.5);
    expect(heightFromWorldY(-10, H, dirt)).toBe(1);
    expect(heightFromWorldY(H + 10, H, dirt)).toBe(0);
  });
});
