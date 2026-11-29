import { describe, expect, it } from 'vitest';
import {
  CSS_PX_PER_METER,
  formatScrollDistance,
  pxToMeters,
  scrollComparisonKey,
  todayScrollPx,
} from './scroll-distance';
import { bumpDay, emptyDay } from './stats';
import { dayKey } from './dates';
import { defaultState, reduce } from './state';

describe('scroll distance formatting', () => {
  it('converts CSS px to metres using 96 px per inch', () => {
    expect(pxToMeters(0)).toBe(0);
    expect(pxToMeters(CSS_PX_PER_METER)).toBeCloseTo(1);
    expect(pxToMeters(CSS_PX_PER_METER * 42)).toBeCloseTo(42);
  });

  it('formats metres and kilometres cleanly', () => {
    expect(formatScrollDistance(0)).toBe('0 m');
    expect(formatScrollDistance(CSS_PX_PER_METER * 3.2)).toBe('3.2 m');
    expect(formatScrollDistance(CSS_PX_PER_METER * 42.4)).toBe('42 m');
    expect(formatScrollDistance(CSS_PX_PER_METER * 1300)).toBe('1.3 km');
    expect(formatScrollDistance(CSS_PX_PER_METER * 12_400)).toBe('12 km');
    expect(formatScrollDistance(CSS_PX_PER_METER * 42, 'th')).toBe('42 ม.');
    expect(formatScrollDistance(CSS_PX_PER_METER * 1300, 'th')).toBe('1.3 กม.');
  });

  it('offers a comparison only near familiar distances', () => {
    expect(scrollComparisonKey(CSS_PX_PER_METER * 10)).toBeNull();
    expect(scrollComparisonKey(CSS_PX_PER_METER * 105)).toBe('scroll.cmpPitch');
    expect(scrollComparisonKey(CSS_PX_PER_METER * 400)).toBe('scroll.cmpLap');
  });
});

describe('scroll distance accumulation and daily reset', () => {
  const T0 = new Date(2026, 10, 29, 10, 0).getTime();
  const T1 = new Date(2026, 10, 30, 10, 0).getTime();
  const d0 = dayKey(T0);
  const d1 = dayKey(T1);

  it('adds distance in every growth mode, and only grows grass while scrolling', () => {
    let s = defaultState(T0);
    expect(s.settings.growthMode).toBe('scrolling');
    s = reduce(s, { type: 'scroll', dy: 800, screenH: 800 }, T0);
    expect(s.statsDaily[d0]!.scrollPx).toBe(800);
    expect(s.meta.scrollPxTotal).toBe(800);
    expect(s.grassState.columns.some((h) => h > 0)).toBe(true);

    s = reduce(s, { type: 'updateSettings', patch: { growthMode: 'screentime' } }, T0);
    const cov = s.grassState.columns.slice();
    s = reduce(s, { type: 'scroll', dy: 400, screenH: 800 }, T0);
    expect(s.statsDaily[d0]!.scrollPx).toBe(1200);
    expect(s.meta.scrollPxTotal).toBe(1200);
    expect(s.grassState.columns).toEqual(cov);

    s = reduce(s, { type: 'updateSettings', patch: { growthMode: 'paused' } }, T0);
    s = reduce(s, { type: 'scroll', dy: 200, screenH: 800 }, T0);
    expect(s.statsDaily[d0]!.scrollPx).toBe(1400);
    expect(s.meta.scrollPxTotal).toBe(1400);
  });

  it('resets today at local midnight but keeps the lifetime total', () => {
    let s = defaultState(T0);
    s = reduce(s, { type: 'scroll', dy: 2000, screenH: 800 }, T0);
    expect(todayScrollPx(s.statsDaily, d0)).toBe(2000);
    s = reduce(s, { type: 'scroll', dy: 500, screenH: 800 }, T1);
    expect(todayScrollPx(s.statsDaily, d0)).toBe(2000);
    expect(todayScrollPx(s.statsDaily, d1)).toBe(500);
    expect(s.meta.scrollPxTotal).toBe(2500);
    expect(s.statsDaily[d0]!.scrollPx).toBe(2000);
  });

  it('emptyDay starts the odometer at zero', () => {
    expect(emptyDay(d0).scrollPx).toBe(0);
    const next = bumpDay({}, d0, { scrollPx: 10 });
    expect(next[d0]!.scrollPx).toBe(10);
  });
});
