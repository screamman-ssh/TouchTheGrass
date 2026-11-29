import { STATS_RETENTION_DAYS } from './constants';
import { daysBetween, lastDays } from './dates';
import type { DailyStats } from './types';

export function emptyDay(date: string): DailyStats {
  return { date, browserMinutes: 0, breaks: 0, seedsEarned: 0, mowSeconds: 0, pullCount: 0, scrollPx: 0 };
}

export function bumpDay(
  stats: Record<string, DailyStats>,
  date: string,
  patch: Partial<Omit<DailyStats, 'date'>>,
): Record<string, DailyStats> {
  const cur = stats[date] ?? emptyDay(date);
  const next = { ...cur };
  for (const [k, v] of Object.entries(patch) as [keyof Omit<DailyStats, 'date'>, number][]) {
    next[k] = (next[k] ?? 0) + v;
  }
  return { ...stats, [date]: next };
}

/** Drop rollups older than the retention window. */
export function prune(stats: Record<string, DailyStats>, today: string, keep = STATS_RETENTION_DAYS) {
  const old = Object.keys(stats).filter((k) => daysBetween(k, today) >= keep);
  if (!old.length) return stats;
  const out = { ...stats };
  for (const k of old) delete out[k];
  return out;
}

/** Consecutive days with at least one qualifying break, ending today (or yesterday if today has none yet). */
export function streak(stats: Record<string, DailyStats>, today: string): number {
  const days = lastDays(today, STATS_RETENTION_DAYS).reverse();
  let i = 0;
  if (!(stats[days[0]]?.breaks > 0)) i = 1;
  let n = 0;
  for (; i < days.length; i++) {
    if (stats[days[i]]?.breaks > 0) n++;
    else break;
  }
  return n;
}

export function series(stats: Record<string, DailyStats>, today: string, n: number): DailyStats[] {
  return lastDays(today, n).map((d) => stats[d] ?? emptyDay(d));
}
