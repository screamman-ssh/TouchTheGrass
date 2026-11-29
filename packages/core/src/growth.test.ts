import { describe, expect, it } from 'vitest';
import { MINUTE } from './constants';
import {
  coverage,
  emptyColumns,
  growColumns,
  heightFromWorldY,
  columnIndexFromCss,
  growColumnsByScroll,
  metersToFullFor,
  sanitizeScrollMetersToFull,
  scrollPxToFull,
  mergeCutColumns,
  mowRange,
  mowRangeCss,
  openTimeFromGap,
  pullPatch,
} from './growth';
import { defaultState, reduce, tick } from './state';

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
    s = reduce(s, { type: 'updateSettings', patch: { growthMode: 'screentime' } }, t0);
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

  it('maps CSS x from the left edge onto a stable column index', () => {
    expect(columnIndexFromCss(0)).toBe(0);
    expect(columnIndexFromCss(9)).toBe(0);
    expect(columnIndexFromCss(10)).toBe(1);
    expect(columnIndexFromCss(100)).toBe(10);
    const a = mowRangeCss(new Array(40).fill(1), 20, 39, 0.2);
    expect(a[1]).toBe(1);
    expect(a[2]).toBe(0.2);
    expect(a[3]).toBe(0.2);
    expect(a[4]).toBe(1);
  });

  it('merges independent cuts by keeping the lower height in each column', () => {
    const base = new Array(20).fill(0.8);
    const left = mowRangeCss(base, 0, 19, 0.2); // columns 0–1
    const right = mowRangeCss(base, 100, 119, 0.1); // columns 10–11
    const merged = mergeCutColumns(left, right);
    expect(merged[0]).toBe(0.2);
    expect(merged[4]).toBe(0.8);
    expect(merged[10]).toBe(0.1);
    expect(merged[15]).toBe(0.8);
    // order of merge does not matter
    expect(mergeCutColumns(right, left)).toEqual(merged);
  });

  it('maps scroll-growth presets to metres and grows by scrolled distance, not screen height', () => {
    expect(metersToFullFor('slow')).toBe(400);
    expect(metersToFullFor('normal')).toBe(200);
    expect(metersToFullFor('fast')).toBe(100);
    expect(metersToFullFor(undefined)).toBe(200);
    expect(metersToFullFor('nope')).toBe(200);
    expect(metersToFullFor('custom', 350)).toBe(350);
    expect(metersToFullFor('custom', 3)).toBe(10);
    expect(metersToFullFor('custom', 20_000)).toBe(10_000);

    const cols = new Array(8).fill(0);
    const normalPx = scrollPxToFull('normal');
    expect(growColumnsByScroll(cols, normalPx)[0]).toBeCloseTo(1);
    expect(growColumnsByScroll(cols, normalPx / 2)[0]).toBeCloseTo(0.5);
    expect(growColumnsByScroll(cols, 0)[0]).toBe(0);
    expect(growColumnsByScroll(new Array(8).fill(0.95), normalPx)[0]).toBe(1);
    // Fast is twice Normal; Slow is half.
    expect(growColumnsByScroll(cols, scrollPxToFull('fast'), metersToFullFor('fast'))[0]).toBeCloseTo(1);
    expect(growColumnsByScroll(cols, scrollPxToFull('slow') / 2, metersToFullFor('slow'))[0]).toBeCloseTo(
      0.5,
    );
    expect(growColumnsByScroll(cols, normalPx, metersToFullFor('fast'))[0]).toBe(1);
    expect(growColumnsByScroll(cols, scrollPxToFull('custom', 250), 250)[0]).toBeCloseTo(1);
  });

  it('clamps custom metres to integers in 10–10000 and keeps the last valid value on bad input', () => {
    expect(sanitizeScrollMetersToFull(250)).toBe(250);
    expect(sanitizeScrollMetersToFull(250.6)).toBe(251);
    expect(sanitizeScrollMetersToFull(3)).toBe(10);
    expect(sanitizeScrollMetersToFull(0)).toBe(10);
    expect(sanitizeScrollMetersToFull(99_999)).toBe(10_000);
    expect(sanitizeScrollMetersToFull(' 120 ')).toBe(120);
    expect(sanitizeScrollMetersToFull('', 350)).toBe(350);
    expect(sanitizeScrollMetersToFull('nope', 350)).toBe(350);
    expect(sanitizeScrollMetersToFull(Number.NaN, 350)).toBe(350);
    expect(sanitizeScrollMetersToFull(undefined)).toBe(200);
  });
});
