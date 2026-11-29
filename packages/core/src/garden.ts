import { FLOWER_KINDS, MAX_PLOTS, MAX_SEEDS, STAGE_AWAY_MS, type FlowerKind } from './constants';
import { daysBetween } from './dates';
import type { FlowerStage, Garden, Plot } from './types';

export const STAGES: FlowerStage[] = ['seed', 'sprout', 'bloom'];

export function emptySeeds(): Record<FlowerKind, number> {
  return Object.fromEntries(FLOWER_KINDS.map((k) => [k, 0])) as Record<FlowerKind, number>;
}

export function emptyPlot(id: number): Plot {
  return {
    id,
    species: null,
    plantedAt: 0,
    stage: 'seed',
    awayMs: 0,
    lastWateredOn: null,
    wilted: false,
    gone: false,
  };
}

export function emptyGarden(): Garden {
  return { seeds: emptySeeds(), plots: Array.from({ length: MAX_PLOTS }, (_, i) => emptyPlot(i)) };
}

export function totalSeeds(g: Garden): number {
  return FLOWER_KINDS.reduce((s, k) => s + (g.seeds[k] || 0), 0);
}

export const isFree = (p: Plot) => p.species === null || p.gone;

/** Award one seed of `kind`. The inventory is capped at MAX_SEEDS across all kinds. */
export function awardSeed(g: Garden, kind: FlowerKind, n = 1): { garden: Garden; awarded: number } {
  const room = Math.max(0, MAX_SEEDS - totalSeeds(g));
  const awarded = Math.min(room, n);
  if (!awarded) return { garden: g, awarded: 0 };
  return { garden: { ...g, seeds: { ...g.seeds, [kind]: (g.seeds[kind] || 0) + awarded } }, awarded };
}

/** Plant one seed of `kind` in a free plot. Planting counts as that day's watering. */
export function plant(g: Garden, plotId: number, kind: FlowerKind, now: number, today: string): Garden {
  const plot = g.plots.find((p) => p.id === plotId);
  if (!plot || !isFree(plot) || (g.seeds[kind] || 0) <= 0) return g;
  const next: Plot = {
    ...emptyPlot(plotId),
    species: kind,
    plantedAt: now,
    lastWateredOn: today,
  };
  return {
    seeds: { ...g.seeds, [kind]: g.seeds[kind] - 1 },
    plots: g.plots.map((p) => (p.id === plotId ? next : p)),
  };
}

export function water(g: Garden, plotId: number, today: string): Garden {
  return {
    ...g,
    plots: g.plots.map((p) =>
      p.id === plotId && !isFree(p) ? { ...p, lastWateredOn: today, wilted: false } : p,
    ),
  };
}

export type PlotStatus = 'empty' | 'lost' | 'watered' | 'thirsty' | 'wilted';

/**
 * Daily care rule (SPEC §9):
 *   0 days since watering → watered today
 *   1 day                 → thirsty (water today)
 *   2 days                → wilted: a whole day was missed; watering today still saves it
 *   3+ days               → lost: a second day was missed while wilted; the plot frees up
 */
export function plotStatus(p: Plot, today: string): PlotStatus {
  if (p.species === null) return 'empty';
  if (p.gone) return 'lost';
  const d = p.lastWateredOn ? daysBetween(p.lastWateredOn, today) : 0;
  if (d <= 0) return 'watered';
  if (d === 1) return 'thirsty';
  if (d === 2) return 'wilted';
  return 'lost';
}

/** Apply wilt / loss for the current local day. Idempotent. */
export function applyNeglect(g: Garden, today: string): Garden {
  let changed = false;
  const plots = g.plots.map((p) => {
    const s = plotStatus(p, today);
    if (s === 'wilted' && !p.wilted) {
      changed = true;
      return { ...p, wilted: true };
    }
    if (s === 'lost' && !p.gone) {
      changed = true;
      return { ...p, gone: true, wilted: false };
    }
    return p;
  });
  return changed ? { ...g, plots } : g;
}

/** Flowers grow from time away (browser closed): one stage per STAGE_AWAY_MS. Wilted flowers pause. */
export function advanceFlowers(g: Garden, awayMs: number): Garden {
  if (awayMs <= 0) return g;
  return {
    ...g,
    plots: g.plots.map((p) => {
      if (isFree(p) || p.wilted || p.stage === 'bloom') return p;
      let acc = p.awayMs + awayMs;
      let idx = STAGES.indexOf(p.stage);
      while (acc >= STAGE_AWAY_MS && idx < STAGES.length - 1) {
        acc -= STAGE_AWAY_MS;
        idx++;
      }
      return { ...p, stage: STAGES[idx], awayMs: idx === STAGES.length - 1 ? 0 : acc };
    }),
  };
}

/** Hours of away time until the next stage, or null when blooming / free. */
export function hoursToNextStage(p: Plot): number | null {
  if (isFree(p) || p.stage === 'bloom') return null;
  return Math.max(0, (STAGE_AWAY_MS - p.awayMs) / 3_600_000);
}

/** CSS x of plot 0's centre, from the left edge. Leaves room for the toolbox crate. */
export const PLOT_ORIGIN_CSS = 80;
/** Distance between neighbouring plot centres, in CSS pixels (left-anchored, same on every tab). */
export const PLOT_PITCH_CSS = 96;

/** Horizontal position of plot `i` in CSS pixels from the left edge of the viewport. */
export function plotCssX(i: number, _n = MAX_PLOTS): number {
  return PLOT_ORIGIN_CSS + (i + 0.5) * PLOT_PITCH_CSS;
}

/** @deprecated 0..1 fraction assuming a 1280px-wide view; prefer plotCssX for the overlay. */
export function plotX(i: number, n = MAX_PLOTS, viewCss = 1280): number {
  return plotCssX(i, n) / viewCss;
}

/** Weight for each flower kind when auto-picking a reward seed: kinds the user has fewer of are more likely. */
export function seedPickWeights(counts: Record<FlowerKind, number>): number[] {
  return FLOWER_KINDS.map((k) => 1 / (1 + Math.max(0, counts[k] ?? 0)));
}

/** Pick a flower kind for a reward seed.
 * `roll` is a 0..1 number (from Math.random or a test). Weights favour kinds with the fewest seeds. */
export function pickSeedKind(counts: Record<FlowerKind, number>, roll: number): FlowerKind {
  const weights = seedPickWeights(counts);
  const total = weights.reduce((s, w) => s + w, 0);
  let t = (Number.isFinite(roll) ? Math.min(1, Math.max(0, roll)) : 0) * total;
  if (t >= total) t = total * (1 - Number.EPSILON);
  for (let i = 0; i < FLOWER_KINDS.length; i++) {
    t -= weights[i];
    if (t < 0) return FLOWER_KINDS[i];
  }
  return FLOWER_KINDS[FLOWER_KINDS.length - 1];
}
