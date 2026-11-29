import type { Locale } from './types';

/** CSS reference density: 96 CSS pixels = 1 inch. */
export const CSS_PX_PER_INCH = 96;
/** CSS pixels in one metre (96 px/in ÷ 0.0254 m/in). */
export const CSS_PX_PER_METER = CSS_PX_PER_INCH / 0.0254;

export function pxToMeters(px: number): number {
  if (!Number.isFinite(px) || px <= 0) return 0;
  return px / CSS_PX_PER_METER;
}

function trimNum(n: number, digits: number): string {
  const s = n.toFixed(digits);
  return s.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

/** Human label for a scrolled CSS-pixel distance, e.g. `42 m` or `1.3 km`. */
export function formatScrollDistance(px: number, locale: Locale = 'en'): string {
  const m = pxToMeters(px);
  const meter = locale === 'th' ? 'ม.' : 'm';
  const km = locale === 'th' ? 'กม.' : 'km';
  if (m < 0.05) return `0 ${meter}`;
  if (m < 10) return `${trimNum(m, 1)} ${meter}`;
  if (m < 1000) return `${Math.round(m)} ${meter}`;
  const k = m / 1000;
  if (k < 10) return `${trimNum(k, 1)} ${km}`;
  return `${Math.round(k)} ${km}`;
}

export type ScrollComparisonKey =
  | 'scroll.cmpPitch'
  | 'scroll.cmpLap'
  | 'scroll.cmpMile'
  | 'scroll.cmp5k'
  | 'scroll.cmp10k'
  | 'scroll.cmpMarathon';

/** A loose, optional comparison when the distance is near a well-known length. */
export function scrollComparisonKey(px: number): ScrollComparisonKey | null {
  const m = pxToMeters(px);
  if (m >= 80 && m < 200) return 'scroll.cmpPitch';
  if (m >= 300 && m < 550) return 'scroll.cmpLap';
  if (m >= 1400 && m < 2000) return 'scroll.cmpMile';
  if (m >= 4000 && m < 7000) return 'scroll.cmp5k';
  if (m >= 8000 && m < 13000) return 'scroll.cmp10k';
  if (m >= 40_000) return 'scroll.cmpMarathon';
  return null;
}

export function todayScrollPx(statsDaily: Record<string, { scrollPx?: number }>, today: string): number {
  return Math.max(0, statsDaily[today]?.scrollPx ?? 0);
}
