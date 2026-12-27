import {
  BREAK_CARE_MS,
  BREAK_COVERAGE_DROP,
  FLOWER_KINDS,
  GRASS_COLUMNS,
  MAX_SEEDS,
  MINUTE,
  DEFAULT_SCROLL_METERS_TO_FULL,
  SCHEMA_VERSION,
  SNOOZE_MS,
  type FlowerKind,
} from './constants';
import { addDays, dayKey, daysBetween } from './dates';
import { disturbEcology, initialEcology, normalizeEcology, spreadEcology } from './ecology';
import {
  advanceFlowers,
  applyNeglect,
  awardSeed,
  emptyGarden,
  emptyPlot,
  pickSeedKind,
  plant,
  totalSeeds,
  water,
} from './garden';
import {
  emptyColumns,
  growColumns,
  growColumnsByScroll,
  metersToFullFor,
  sanitizeScrollMetersToFull,
  mowRangeCss,
  openTimeFromGap,
  pullPatchCss,
  resample,
} from './growth';
import { sanitizeToolboxPos } from './toolbox';
import { bumpDay, emptyDay, prune } from './stats';
import {
  DEFAULT_GROWTH_MODE,
  DEFAULT_SCROLL_GROWTH_SPEED,
  DEFAULT_SEED_PICK,
  DEFAULT_TOOL_SIZE,
  DEFAULT_WIND,
  GROWTH_MODES,
  SCROLL_GROWTH_SPEEDS,
  SEED_PICKS,
  TOOL_SIZES,
  WIND_SPEEDS,
  type GrowthMode,
  type ScrollGrowthSpeed,
  type Locale,
  type SeedPick,
  type ToolSize,
  type Settings,
  type Tool,
  type TtgState,
  type WindSpeed,
} from './types';

export function defaultLocale(lang?: string): Locale {
  return lang && lang.toLowerCase().startsWith('th') ? 'th' : 'en';
}

export function defaultSettings(lang?: string): Settings {
  return {
    growthMinutesToFull: 40,
    reminderMinutes: 20,
    reminderEnabled: true,
    overlayEnabled: true,
    extensionEnabled: true,
    excludedHosts: [],
    locale: defaultLocale(lang),
    wind: DEFAULT_WIND,
    growthMode: DEFAULT_GROWTH_MODE,
    seedPick: DEFAULT_SEED_PICK,
    toolboxX: 0,
    toolboxY: 0,
    showScrollDistance: true,
    scrollGrowthSpeed: DEFAULT_SCROLL_GROWTH_SPEED,
    scrollMetersToFull: DEFAULT_SCROLL_METERS_TO_FULL,
    toolSize: DEFAULT_TOOL_SIZE,
  };
}

/** Stable uint32 meadow seed derived from a timestamp so two calls with the same `now` agree. */
export function meadowSeedFrom(now: number): number {
  return (Math.imul(now ^ 0x9e3779b9, 1664525) + 1013904223) >>> 0;
}

export function defaultState(now: number, lang?: string): TtgState {
  return {
    settings: defaultSettings(lang),
    grassState: {
      columns: emptyColumns(),
      updatedAt: now,
      seed: meadowSeedFrom(now),
      ecology: initialEcology(meadowSeedFrom(now), now),
    },
    garden: emptyGarden(),
    statsDaily: {},
    meta: {
      schemaVersion: SCHEMA_VERSION,
      installedAt: now,
      lastTickAt: now,
      reminderOpenMs: 0,
      lastReminderAt: 0,
      reminderDue: false,
      pendingRewards: 0,
      lastAwayStartedAt: 0,
      tool: 'off',
      seed: null,
      lastClaimedKind: null,
      lastClaimedAt: 0,
      scrollPxTotal: 0,
    },
  };
}

/** Fill in missing fields from storage (older or partial data). */
export function normalize(raw: Partial<TtgState> | undefined, now: number, lang?: string): TtgState {
  const d = defaultState(now, lang);
  if (!raw) return d;
  const garden = { ...d.garden, ...(raw.garden ?? {}) };
  garden.seeds = { ...d.garden.seeds, ...(raw.garden?.seeds ?? {}) };
  garden.plots = d.garden.plots.map((p, i) => ({
    ...emptyPlot(i),
    ...(raw.garden?.plots?.[i] ?? {}),
    id: i,
  }));
  return {
    settings: sanitizeSettings({ ...d.settings, ...(raw.settings ?? {}) }),
    grassState: (() => {
      const seed =
        typeof raw.grassState?.seed === 'number' && Number.isFinite(raw.grassState.seed)
          ? raw.grassState.seed >>> 0
          : meadowSeedFrom(raw.meta?.installedAt ?? now);
      return {
        ...d.grassState,
        ...(raw.grassState ?? {}),
        columns: resample(raw.grassState?.columns ?? d.grassState.columns, GRASS_COLUMNS),
        seed,
        ecology: normalizeEcology(raw.grassState?.ecology, seed, now),
      };
    })(),
    garden,
    statsDaily: Object.fromEntries(
      Object.entries(raw.statsDaily ?? {}).map(([k, day]) => [k, { ...emptyDay(k), ...day, date: k }]),
    ),
    meta: {
      ...d.meta,
      ...(raw.meta ?? {}),
      schemaVersion: SCHEMA_VERSION,
      scrollPxTotal: Math.max(0, Number(raw.meta?.scrollPxTotal) || 0),
    },
  };
}

/** Keep watering dates in place across a disabled gap so wilt/loss does not apply for that period. */
function holdWateringDates(s: TtgState, now: number): TtgState['garden'] {
  const shift = daysBetween(dayKey(s.meta.lastTickAt), dayKey(now));
  if (shift === 0) return s.garden;
  return {
    ...s.garden,
    plots: s.garden.plots.map((p) =>
      p.lastWateredOn ? { ...p, lastWateredOn: addDays(p.lastWateredOn, shift) } : p,
    ),
  };
}

/**
 * While the extension is disabled, advance lastTickAt (and watering dates) so the
 * disabled gap is not later counted as open time, away time, or missed watering days.
 */
function tickWhileDisabled(s: TtgState, now: number): TtgState {
  const garden = holdWateringDates(s, now);
  if (s.meta.lastTickAt === now && !s.meta.reminderDue && garden === s.garden) return s;
  return {
    ...s,
    garden,
    meta: { ...s.meta, lastTickAt: now, reminderDue: false },
  };
}

/**
 * The background clock. Applies elapsed open time (grass growth, reminder, browser minutes) and
 * away time (flowers), plus daily wilt/loss. Call on every alarm and on startup / wake.
 * `browserJustStarted` forces the whole gap to count as closed time.
 * While the extension is disabled the clock freezes and the gap is discarded.
 */
export function tick(s: TtgState, now: number, browserJustStarted = false): TtgState {
  if (!s.settings.extensionEnabled) return tickWhileDisabled(s, now);
  const gap = now - s.meta.lastTickAt;
  const { openMs, awayMs } = browserJustStarted
    ? { openMs: 0, awayMs: Math.max(0, gap) }
    : openTimeFromGap(gap);
  const today = dayKey(now);

  const next: TtgState = { ...s, meta: { ...s.meta, lastTickAt: now } };
  if (openMs > 0) {
    const baseEcology = s.grassState.ecology ?? initialEcology(s.grassState.seed, now);
    if (s.settings.growthMode === 'screentime') {
      const columns = growColumns(s.grassState.columns, openMs, s.settings.growthMinutesToFull);
      next.grassState = {
        ...s.grassState,
        columns,
        ecology: spreadEcology(baseEcology, columns, s.grassState.seed, now),
        updatedAt: now,
      };
    } else if (s.settings.growthMode === 'scrolling') {
      const ecology = spreadEcology(baseEcology, s.grassState.columns, s.grassState.seed, now);
      if (ecology !== baseEcology) next.grassState = { ...s.grassState, ecology };
    }
    next.statsDaily = bumpDay(next.statsDaily, today, { browserMinutes: openMs / MINUTE });
    const reminderOpenMs = s.meta.reminderOpenMs + openMs;
    const due =
      s.meta.reminderDue ||
      (s.settings.reminderEnabled && reminderOpenMs >= s.settings.reminderMinutes * MINUTE);
    next.meta = {
      ...next.meta,
      reminderOpenMs,
      reminderDue: due,
      lastReminderAt: due && !s.meta.reminderDue ? now : s.meta.lastReminderAt,
    };
  }
  if (awayMs > 0) {
    next.garden = advanceFlowers(next.garden, awayMs);
    next.meta = { ...next.meta, lastAwayStartedAt: s.meta.lastTickAt };
  }
  next.garden = applyNeglect(next.garden, today);
  next.statsDaily = prune(next.statsDaily, today);
  return next;
}

export type Action =
  | { type: 'setTool'; tool: Tool }
  | { type: 'setSeed'; seed: FlowerKind | null }
  | { type: 'mow'; from: number; to: number; height?: number }
  | { type: 'mowBatch'; cuts: { from: number; to: number; height?: number }[] }
  | { type: 'pull'; center: number; radius: number }
  | { type: 'scroll'; dy: number; screenH: number }
  | { type: 'break'; roll?: number }
  | { type: 'water'; plotId: number }
  | { type: 'waterAll' }
  | { type: 'plant'; plotId: number; kind: FlowerKind }
  | { type: 'careTime'; ms: number; tool: Tool }
  | { type: 'claimReward'; kind: FlowerKind; celebrate?: boolean }
  | { type: 'dismissReward' }
  | { type: 'dismissReminder' }
  | { type: 'snoozeReminder' }
  | { type: 'updateSettings'; patch: Partial<Settings> }
  | { type: 'setExcluded'; host: string; excluded: boolean }
  | { type: 'reset' };

/** Pure reducer for every user action. The background worker is the only writer. */
const DISABLED_BLOCKED = new Set<Action['type']>([
  'mow',
  'mowBatch',
  'pull',
  'scroll',
  'water',
  'waterAll',
  'plant',
  'careTime',
  'break',
  'claimReward',
]);

export function reduce(s: TtgState, a: Action, now: number): TtgState {
  const today = dayKey(now);
  if (!s.settings.extensionEnabled && DISABLED_BLOCKED.has(a.type)) return s;
  switch (a.type) {
    case 'setTool':
      return { ...s, meta: { ...s.meta, tool: a.tool, seed: a.tool === 'off' ? s.meta.seed : null } };
    case 'setSeed':
      return { ...s, meta: { ...s.meta, seed: a.seed, tool: a.seed ? 'off' : s.meta.tool } };
    case 'mow': {
      const columns = mowRangeCss(s.grassState.columns, a.from, a.to, a.height);
      const base = s.grassState.ecology ?? initialEcology(s.grassState.seed, now);
      return {
        ...s,
        grassState: {
          ...s.grassState,
          columns,
          ecology: disturbEcology(base, s.grassState.columns, columns, s.grassState.seed),
        },
      };
    }
    case 'mowBatch': {
      let columns = s.grassState.columns;
      for (const cut of a.cuts) columns = mowRangeCss(columns, cut.from, cut.to, cut.height);
      const base = s.grassState.ecology ?? initialEcology(s.grassState.seed, now);
      return {
        ...s,
        grassState: {
          ...s.grassState,
          columns,
          ecology: disturbEcology(base, s.grassState.columns, columns, s.grassState.seed),
        },
      };
    }
    case 'pull': {
      const columns = pullPatchCss(s.grassState.columns, a.center, a.radius);
      const base = s.grassState.ecology ?? initialEcology(s.grassState.seed, now);
      return {
        ...s,
        grassState: {
          ...s.grassState,
          columns,
          ecology: disturbEcology(base, s.grassState.columns, columns, s.grassState.seed),
        },
        statsDaily: bumpDay(s.statsDaily, today, { pullCount: 1 }),
      };
    }
    case 'scroll': {
      const dy = Math.abs(a.dy);
      if (!(dy > 0)) return s;
      const next = {
        ...s,
        statsDaily: bumpDay(s.statsDaily, today, { scrollPx: dy }),
        meta: { ...s.meta, scrollPxTotal: (s.meta.scrollPxTotal ?? 0) + dy },
      };
      if (s.settings.growthMode !== 'scrolling' || !(a.screenH > 0)) return next;
      return {
        ...next,
        grassState: {
          ...next.grassState,
          columns: growColumnsByScroll(
            next.grassState.columns,
            dy,
            metersToFullFor(s.settings.scrollGrowthSpeed, s.settings.scrollMetersToFull),
          ),
          updatedAt: now,
        },
      };
    }
    case 'water':
      return { ...s, garden: water(s.garden, a.plotId, today) };
    case 'waterAll':
      return {
        ...s,
        garden: s.garden.plots.reduce((g, p) => water(g, p.id, today), s.garden),
      };
    case 'plant': {
      const garden = plant(s.garden, a.plotId, a.kind, now, today);
      const left = garden.seeds[a.kind] ?? 0;
      return { ...s, garden, meta: { ...s.meta, seed: left > 0 ? s.meta.seed : null } };
    }
    case 'careTime':
      return a.tool === 'scissors'
        ? { ...s, statsDaily: bumpDay(s.statsDaily, today, { mowSeconds: Math.round(a.ms / 1000) }) }
        : s;
    case 'break': {
      const nextMeta = {
        ...s.meta,
        reminderDue: false,
        reminderOpenMs: 0,
      };
      const next = {
        ...s,
        statsDaily: bumpDay(s.statsDaily, today, { breaks: 1 }),
        meta: nextMeta,
      };
      if (s.settings.seedPick === 'choose') {
        return {
          ...next,
          meta: { ...nextMeta, pendingRewards: Math.min(3, s.meta.pendingRewards + 1) },
        };
      }
      // random (default): pick a kind, award immediately, celebrate with lastClaimedKind
      if (totalSeeds(s.garden) >= MAX_SEEDS) {
        return {
          ...next,
          meta: { ...nextMeta, pendingRewards: Math.min(3, s.meta.pendingRewards + 1) },
        };
      }
      const roll = typeof a.roll === 'number' ? a.roll : Math.random();
      const kind = pickSeedKind(s.garden.seeds, roll);
      const { garden, awarded } = awardSeed(s.garden, kind);
      return {
        ...next,
        garden,
        statsDaily: awarded ? bumpDay(next.statsDaily, today, { seedsEarned: awarded }) : next.statsDaily,
        meta: { ...nextMeta, lastClaimedKind: kind, lastClaimedAt: now, pendingRewards: 0 },
      };
    }
    case 'claimReward': {
      if (s.meta.pendingRewards <= 0) return s;
      const { garden, awarded } = awardSeed(s.garden, a.kind);
      const pending = s.meta.pendingRewards - 1;
      return {
        ...s,
        garden,
        statsDaily: awarded ? bumpDay(s.statsDaily, today, { seedsEarned: awarded }) : s.statsDaily,
        meta: {
          ...s.meta,
          pendingRewards: pending,
          // Celebrate only when requested (auto-pick). A manual click must not
          // flash the “+1 Kind seed” card — lastClaimedKind would do that.
          ...(a.celebrate && pending <= 0 ? { lastClaimedKind: a.kind, lastClaimedAt: now } : {}),
        },
      };
    }
    case 'dismissReward':
      return { ...s, meta: { ...s.meta, lastClaimedKind: null, lastClaimedAt: 0 } };
    case 'dismissReminder':
      return { ...s, meta: { ...s.meta, reminderDue: false, reminderOpenMs: 0 } };
    case 'snoozeReminder':
      return {
        ...s,
        meta: {
          ...s.meta,
          reminderDue: false,
          reminderOpenMs: Math.max(0, s.settings.reminderMinutes * MINUTE - SNOOZE_MS),
        },
      };
    case 'updateSettings':
      return { ...s, settings: sanitizeSettings({ ...s.settings, ...a.patch }, s.settings) };
    case 'setExcluded': {
      const host = normalizeHost(a.host);
      if (!host) return s;
      const set = new Set(s.settings.excludedHosts);
      if (a.excluded) set.add(host);
      else set.delete(host);
      return { ...s, settings: { ...s.settings, excludedHosts: [...set].sort() } };
    }
    case 'reset':
      return { ...defaultState(now, s.settings.locale), settings: s.settings };
  }
}

export function sanitizeSettings(x: Settings, prev?: Settings): Settings {
  const num = (v: unknown, lo: number, hi: number, d: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d;
  const toolbox = sanitizeToolboxPos({ x: x.toolboxX, y: x.toolboxY });
  return {
    growthMinutesToFull: num(x.growthMinutesToFull, 15, 120, 40),
    reminderMinutes: num(x.reminderMinutes, 5, 60, 20),
    reminderEnabled: !!x.reminderEnabled,
    overlayEnabled: !!x.overlayEnabled,
    extensionEnabled: x.extensionEnabled !== false,
    excludedHosts: Array.isArray(x.excludedHosts)
      ? [...new Set(x.excludedHosts.map(normalizeHost).filter(Boolean) as string[])].sort()
      : [],
    locale: x.locale === 'th' ? 'th' : 'en',
    wind: (WIND_SPEEDS as readonly string[]).includes(x.wind) ? (x.wind as WindSpeed) : DEFAULT_WIND,
    growthMode: (GROWTH_MODES as readonly string[]).includes(x.growthMode)
      ? (x.growthMode as GrowthMode)
      : DEFAULT_GROWTH_MODE,
    seedPick: (SEED_PICKS as readonly string[]).includes(x.seedPick)
      ? (x.seedPick as SeedPick)
      : DEFAULT_SEED_PICK,
    toolboxX: toolbox.x,
    toolboxY: toolbox.y,
    showScrollDistance: x.showScrollDistance !== false,
    scrollGrowthSpeed: (SCROLL_GROWTH_SPEEDS as readonly string[]).includes(x.scrollGrowthSpeed)
      ? (x.scrollGrowthSpeed as ScrollGrowthSpeed)
      : DEFAULT_SCROLL_GROWTH_SPEED,
    scrollMetersToFull: sanitizeScrollMetersToFull(x.scrollMetersToFull, prev?.scrollMetersToFull),
    toolSize: (TOOL_SIZES as readonly string[]).includes(x.toolSize)
      ? (x.toolSize as ToolSize)
      : DEFAULT_TOOL_SIZE,
  };
}

export function normalizeHost(h: string): string | null {
  let v = (h || '').trim().toLowerCase();
  if (!v) return null;
  try {
    if (v.includes('://')) v = new URL(v).hostname;
  } catch {
    return null;
  }
  v = v.replace(/^www\./, '').replace(/\/.*$/, '');
  return /^[a-z0-9.-]+(:\d+)?$/.test(v) ? v : null;
}

export function isExcluded(settings: Settings, hostname: string): boolean {
  const h = normalizeHost(hostname);
  if (!h) return false;
  return settings.excludedHosts.some((e) => h === e || h.endsWith('.' + e));
}

/** Break tracking for a single care session (content-script side). */
export function isQualifyingBreak(careMs: number, coverageBefore: number, coverageAfter: number): boolean {
  return careMs >= BREAK_CARE_MS || coverageBefore - coverageAfter >= BREAK_COVERAGE_DROP;
}

export { FLOWER_KINDS };
