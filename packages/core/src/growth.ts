import {
  COLUMN_CSS_PX,
  GRASS_COLUMNS,
  MAX_OPEN_GAP_MS,
  MINUTE,
  MOW_FLOOR,
  PULL_FLOOR,
  DEFAULT_SCROLL_METERS_TO_FULL,
  SCROLL_METERS_MAX,
  SCROLL_METERS_MIN,
  SCROLL_METERS_TO_FULL,
} from './constants';
import { CSS_PX_PER_METER } from './scroll-distance';
import type { ScrollGrowthSpeed } from './types';

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function emptyColumns(n = GRASS_COLUMNS): number[] {
  return new Array(n).fill(0);
}

/**
 * How much of the wall-clock gap since the last tick counts as browser-open time.
 * The background clock ticks every 30 s while the browser runs. A longer gap means the browser
 * was closed, or the machine slept / suspended the process: that time is not open time, so the
 * grass freezes. (Assumption for SPEC §13: machine sleep counts as closed.)
 */
export function openTimeFromGap(
  gapMs: number,
  maxGapMs = MAX_OPEN_GAP_MS,
): { openMs: number; awayMs: number } {
  if (!Number.isFinite(gapMs) || gapMs <= 0) return { openMs: 0, awayMs: 0 };
  if (gapMs <= maxGapMs) return { openMs: gapMs, awayMs: 0 };
  return { openMs: 0, awayMs: gapMs };
}

/** Linear growth: from 0 to full in `minutesToFull` minutes of browser-open time. */
export function growColumns(columns: number[], openMs: number, minutesToFull: number): number[] {
  if (openMs <= 0) return columns;
  const delta = openMs / (Math.max(1, minutesToFull) * MINUTE);
  return columns.map((h) => clamp01(h + delta));
}

export function coverage(columns: number[]): number {
  if (!columns.length) return 0;
  let s = 0;
  for (const h of columns) s += h;
  return s / columns.length;
}

/** Minutes of open time until the average height reaches full cover. */
export function minutesToFullCover(columns: number[], minutesToFull: number): number {
  return Math.max(0, (1 - coverage(columns)) * minutesToFull);
}

/** Scissors: lower every column in [from, to] (fractions of the width, 0..1)
 * to `height` (0..1). Columns already shorter than `height` are left alone,
 * so a high stroke leaves tall grass that a lower stroke would have shortened.
 * The default height is stubble (`MOW_FLOOR`). */
export function mowRange(columns: number[], from: number, to: number, height = MOW_FLOOR): number[] {
  const n = columns.length;
  const cut = clamp01(height);
  const a = Math.max(0, Math.floor(Math.min(from, to) * n));
  const b = Math.min(n - 1, Math.ceil(Math.max(from, to) * n));
  const out = columns.slice();
  for (let i = a; i <= b; i++) out[i] = Math.min(out[i], cut);
  return out;
}

/** Map a world-space Y (0 at the top of the meadow canvas) to a 0..1 cut height.
 * The dirt strip sits at the bottom `dirtH` world pixels: Y at the dirt is 0,
 * Y at the top of the canvas is 1. */
export function heightFromWorldY(y: number, worldH: number, dirtH = 2): number {
  const usable = worldH - dirtH;
  if (!(usable > 0) || !Number.isFinite(y)) return 0;
  return clamp01((usable - y) / usable);
}

/** Hand: yank a patch centred at `center` (0..1) with `radius` as a fraction of the width. */
export function pullPatch(columns: number[], center: number, radius: number): number[] {
  const n = columns.length;
  const c = center * n;
  const r = Math.max(1, radius * n);
  const out = columns.slice();
  for (let i = Math.max(0, Math.floor(c - r)); i <= Math.min(n - 1, Math.ceil(c + r)); i++) {
    out[i] = PULL_FLOOR;
  }
  return out;
}

/** Resample a height field to a different column count (e.g. after a schema change). */
export function resample(columns: number[], n: number): number[] {
  if (columns.length === n) return columns.slice();
  if (!columns.length) return emptyColumns(n);
  const out = new Array(n);
  for (let i = 0; i < n; i++)
    out[i] = columns[Math.min(columns.length - 1, Math.floor((i / n) * columns.length))];
  return out;
}

export type CoverageWord = 'bare' | 'ankle' | 'knee' | 'waist' | 'full';
export function coverageWord(c: number): CoverageWord {
  if (c < 0.1) return 'bare';
  if (c < 0.35) return 'ankle';
  if (c < 0.65) return 'knee';
  if (c < 0.95) return 'waist';
  return 'full';
}

/** Column index for a CSS x from the left edge of the viewport. */
export function columnIndexFromCss(cssX: number, columns = GRASS_COLUMNS, colPx = COLUMN_CSS_PX): number {
  if (!Number.isFinite(cssX) || colPx <= 0 || columns <= 0) return 0;
  return Math.max(0, Math.min(columns - 1, Math.floor(cssX / colPx)));
}

/** Cut columns covering the CSS-pixel range [fromCss, toCss] down to `height`. */
export function mowRangeCss(
  columns: number[],
  fromCss: number,
  toCss: number,
  height = MOW_FLOOR,
  colPx = COLUMN_CSS_PX,
): number[] {
  const a = columnIndexFromCss(Math.min(fromCss, toCss), columns.length, colPx);
  const b = columnIndexFromCss(Math.max(fromCss, toCss), columns.length, colPx);
  const cut = clamp01(height);
  const out = columns.slice();
  for (let i = a; i <= b; i++) out[i] = Math.min(out[i], cut);
  return out;
}

/** Yank a patch centred at `centerCss` with `radiusCss` in CSS pixels. */
export function pullPatchCss(
  columns: number[],
  centerCss: number,
  radiusCss: number,
  colPx = COLUMN_CSS_PX,
): number[] {
  return mowRangeCss(columns, centerCss - radiusCss, centerCss + radiusCss, PULL_FLOOR, colPx);
}

/** Merge two views of the same meadow after independent cuts: each column keeps the lower height. */
export function mergeCutColumns(a: number[], b: number[]): number[] {
  const n = Math.max(a.length, b.length);
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const av = i < a.length ? a[i] : 0;
    const bv = i < b.length ? b[i] : 0;
    out[i] = Math.min(av, bv);
  }
  return out;
}

/** Integer metres in the allowed custom range, or `fallback` when the value is not a number. */
export function sanitizeScrollMetersToFull(
  v: unknown,
  fallback: unknown = DEFAULT_SCROLL_METERS_TO_FULL,
): number {
  const parse = (x: unknown): number | null => {
    if (typeof x === 'string' && x.trim() === '') return null;
    const n = typeof x === 'number' ? x : typeof x === 'string' ? Number(x.trim()) : NaN;
    if (!Number.isFinite(n)) return null;
    return Math.min(SCROLL_METERS_MAX, Math.max(SCROLL_METERS_MIN, Math.round(n)));
  };
  return parse(v) ?? parse(fallback) ?? DEFAULT_SCROLL_METERS_TO_FULL;
}

/** Metres of scrolling to grow from bare dirt to full cover for a speed (or a custom value). */
export function metersToFullFor(speed?: ScrollGrowthSpeed | string, customMeters?: number): number {
  if (speed === 'custom') return sanitizeScrollMetersToFull(customMeters);
  if (speed === 'slow' || speed === 'fast' || speed === 'normal') return SCROLL_METERS_TO_FULL[speed];
  return SCROLL_METERS_TO_FULL.normal;
}

/** CSS pixels of scrolling that grow the grass from 0 to full at this speed. */
export function scrollPxToFull(speed?: ScrollGrowthSpeed | string, customMeters?: number): number {
  return metersToFullFor(speed, customMeters) * CSS_PX_PER_METER;
}

/** Grow the field by scrolled distance. `deltaPx` is accumulated |scroll| in CSS pixels.
 * Growth is based on physical distance (96 CSS px = 1 inch), not viewport height. */
export function growColumnsByScroll(
  columns: number[],
  deltaPx: number,
  metersToFull: number = SCROLL_METERS_TO_FULL.normal,
): number[] {
  if (!(deltaPx > 0) || !(metersToFull > 0)) return columns;
  const delta = deltaPx / (metersToFull * CSS_PX_PER_METER);
  return columns.map((h) => clamp01(h + delta));
}
