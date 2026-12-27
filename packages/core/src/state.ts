import {
  ANIMAL_KINDS,
  BREAK_CARE_MS,
  BREAK_COVERAGE_DROP,
  DEFAULT_SCROLL_METERS_TO_FULL,
  GRASS_COLUMNS,
  MAX_EGGS,
  MINUTE,
  SCHEMA_VERSION,
  SNOOZE_MS,
  type AnimalKind,
} from './constants';
import { dayKey } from './dates';
import { disturbEcology, initialEcology, normalizeEcology, spreadEcology } from './ecology';
import {
  awardEgg,
  emptyMeadow,
  isAnimalKind,
  normalizeMeadow,
  pickAnimalKind,
  pickupAnimal,
  placeEgg,
  removeAnimal,
  totalEggs,
  type LegacyGarden,
} from './meadow';
import {
  emptyColumns,
  growColumns,
  growColumnsByScroll,
  metersToFullFor,
  mowRangeCss,
  openTimeFromGap,
  pullPatchCss,
  resample,
  sanitizeScrollMetersToFull,
} from './growth';
import { sanitizeToolboxPos } from './toolbox';
import { bumpDay, emptyDay, prune } from './stats';
import {
  DEFAULT_EGG_PICK,
  DEFAULT_GROWTH_MODE,
  DEFAULT_SCROLL_GROWTH_SPEED,
  DEFAULT_TOOL_SIZE,
  DEFAULT_WIND,
  EGG_PICKS,
  GROWTH_MODES,
  SCROLL_GROWTH_SPEEDS,
  TOOL_SIZES,
  WIND_SPEEDS,
  type DailyStats,
  type EggPick,
  type GrowthMode,
  type Locale,
  type ScrollGrowthSpeed,
  type Settings,
  type Tool,
  type ToolSize,
  type TtgState,
  type WindSpeed,
} from './types';

type RawSettings = Partial<Settings> & { seedPick?: unknown };
type RawMeta = Partial<TtgState['meta']> & { tool?: unknown; seed?: unknown };
type RawState = Omit<Partial<TtgState>, 'settings' | 'statsDaily' | 'meta'> & {
  garden?: LegacyGarden;
  settings?: RawSettings;
  statsDaily?: Record<string, Partial<DailyStats> & { seedsEarned?: number }>;
  meta?: RawMeta;
};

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
    eggPick: DEFAULT_EGG_PICK,
    toolboxX: 0,
    toolboxY: 0,
    showScrollDistance: true,
    scrollGrowthSpeed: DEFAULT_SCROLL_GROWTH_SPEED,
    scrollMetersToFull: DEFAULT_SCROLL_METERS_TO_FULL,
    toolSize: DEFAULT_TOOL_SIZE,
  };
}

// Stable uint32 meadow seed derived from a timestamp so two calls with the same now agree.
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
    meadow: emptyMeadow(),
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
      egg: null,
      lastClaimedKind: null,
      lastClaimedAt: 0,
      scrollPxTotal: 0,
    },
  };
}

function sanitizeTool(t: unknown): Tool {
  return t === 'scissors' || t === 'hand' ? t : 'off';
}

// Fill in missing fields and idempotently migrate legacy v2 garden data to animal eggs.
export function normalize(raw: RawState | undefined, now: number, lang?: string): TtgState {
  const d = defaultState(now, lang);
  if (!raw) return d;

  const seed =
    typeof raw.grassState?.seed === 'number' && Number.isFinite(raw.grassState.seed)
      ? raw.grassState.seed >>> 0
      : meadowSeedFrom(raw.meta?.installedAt ?? now);

  const rawSettings: RawSettings = raw.settings ?? {};
  const migratedEggPick = rawSettings.eggPick ?? rawSettings.seedPick;
  const settings = sanitizeSettings({ ...d.settings, ...rawSettings, eggPick: migratedEggPick as EggPick });
  const meadow = normalizeMeadow(raw.meadow, raw.garden, seed, now);

  const statsDaily: Record<string, DailyStats> = {};
  for (const [k, day] of Object.entries(raw.statsDaily ?? {})) {
    const base = emptyDay(k);
    const eggsEarned =
      typeof day?.eggsEarned === 'number' && Number.isFinite(day.eggsEarned)
        ? day.eggsEarned
        : typeof day?.seedsEarned === 'number' && Number.isFinite(day.seedsEarned)
          ? day.seedsEarned
          : 0;
    statsDaily[k] = {
      ...base,
      ...day,
      eggsEarned,
      date: k,
    };
  }

  const rawMeta: RawMeta = raw.meta ?? {};
  const egg = isAnimalKind(rawMeta.egg) ? rawMeta.egg : null;
  const lastClaimedKind = isAnimalKind(rawMeta.lastClaimedKind) ? rawMeta.lastClaimedKind : null;

  return {
    settings,
    grassState: {
      ...d.grassState,
      ...(raw.grassState ?? {}),
      columns: resample(raw.grassState?.columns ?? d.grassState.columns, GRASS_COLUMNS),
      seed,
      ecology: normalizeEcology(raw.grassState?.ecology, seed, now),
    },
    meadow,
    statsDaily,
    meta: {
      ...d.meta,
      ...rawMeta,
      tool: sanitizeTool(rawMeta.tool),
      egg,
      lastClaimedKind,
      lastClaimedAt: lastClaimedKind ? Number(rawMeta.lastClaimedAt) || 0 : 0,
      schemaVersion: SCHEMA_VERSION,
      scrollPxTotal: Math.max(0, Number(rawMeta.scrollPxTotal) || 0),
    },
  };
}

// While the extension is disabled, advance lastTickAt so the disabled gap is discarded.
function tickWhileDisabled(s: TtgState, now: number): TtgState {
  if (s.meta.lastTickAt === now && !s.meta.reminderDue) return s;
  return {
    ...s,
    meta: { ...s.meta, lastTickAt: now, reminderDue: false },
  };
}

// Background clock: applies elapsed open time (grass growth, ecology, reminders, browser minutes).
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
    next.meta = { ...next.meta, lastAwayStartedAt: s.meta.lastTickAt };
  }
  next.statsDaily = prune(next.statsDaily, today);
  return next;
}

export type Action =
  | { type: 'setTool'; tool: Tool }
  | { type: 'setEgg'; egg: AnimalKind | null }
  | { type: 'placeEgg'; kind: AnimalKind; x: number }
  | { type: 'pickupAnimal'; id: string }
  | { type: 'removeAnimal'; id: string }
  | { type: 'mow'; from: number; to: number; height?: number }
  | { type: 'mowBatch'; cuts: { from: number; to: number; height?: number }[] }
  | { type: 'pull'; center: number; radius: number }
  | { type: 'scroll'; dy: number; screenH: number }
  | { type: 'break'; roll?: number }
  | { type: 'careTime'; ms: number; tool: Tool }
  | { type: 'claimReward'; kind: AnimalKind; celebrate?: boolean }
  | { type: 'dismissReward' }
  | { type: 'dismissReminder' }
  | { type: 'snoozeReminder' }
  | { type: 'updateSettings'; patch: Partial<Settings> }
  | { type: 'setExcluded'; host: string; excluded: boolean }
  | { type: 'reset' };

const DISABLED_BLOCKED = new Set<Action['type']>([
  'mow',
  'mowBatch',
  'pull',
  'scroll',
  'placeEgg',
  'pickupAnimal',
  'removeAnimal',
  'careTime',
  'break',
  'claimReward',
]);

// Pure reducer for every user action.
export function reduce(s: TtgState, a: Action, now: number): TtgState {
  const today = dayKey(now);
  if (!s.settings.extensionEnabled && DISABLED_BLOCKED.has(a.type)) return s;
  switch (a.type) {
    case 'setTool':
      return { ...s, meta: { ...s.meta, tool: a.tool, egg: a.tool === 'off' ? s.meta.egg : null } };
    case 'setEgg':
      return { ...s, meta: { ...s.meta, egg: a.egg, tool: a.egg ? 'off' : s.meta.tool } };
    case 'placeEgg': {
      const meadow = placeEgg(s.meadow, a.kind, a.x, now);
      const left = meadow.eggs[a.kind] ?? 0;
      return { ...s, meadow, meta: { ...s.meta, egg: left > 0 ? s.meta.egg : null } };
    }
    case 'pickupAnimal':
      return { ...s, meadow: pickupAnimal(s.meadow, a.id) };
    case 'removeAnimal':
      return { ...s, meadow: removeAnimal(s.meadow, a.id) };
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
      if (s.settings.eggPick === 'choose') {
        return {
          ...next,
          meta: { ...nextMeta, pendingRewards: Math.min(3, s.meta.pendingRewards + 1) },
        };
      }
      if (totalEggs(s.meadow) >= MAX_EGGS) {
        return {
          ...next,
          meta: { ...nextMeta, pendingRewards: Math.min(3, s.meta.pendingRewards + 1) },
        };
      }
      const roll = typeof a.roll === 'number' ? a.roll : Math.random();
      const kind = pickAnimalKind(s.meadow.eggs, roll);
      const { meadow, awarded } = awardEgg(s.meadow, kind);
      return {
        ...next,
        meadow,
        statsDaily: awarded ? bumpDay(next.statsDaily, today, { eggsEarned: awarded }) : next.statsDaily,
        meta: { ...nextMeta, lastClaimedKind: kind, lastClaimedAt: now, pendingRewards: 0 },
      };
    }
    case 'claimReward': {
      if (s.meta.pendingRewards <= 0) return s;
      const { meadow, awarded } = awardEgg(s.meadow, a.kind);
      const pending = s.meta.pendingRewards - 1;
      return {
        ...s,
        meadow,
        statsDaily: awarded ? bumpDay(s.statsDaily, today, { eggsEarned: awarded }) : s.statsDaily,
        meta: {
          ...s.meta,
          pendingRewards: pending,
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
    eggPick: (EGG_PICKS as readonly string[]).includes(x.eggPick) ? (x.eggPick as EggPick) : DEFAULT_EGG_PICK,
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

export function isQualifyingBreak(careMs: number, coverageBefore: number, coverageAfter: number): boolean {
  return careMs >= BREAK_CARE_MS || coverageBefore - coverageAfter >= BREAK_COVERAGE_DROP;
}

export { ANIMAL_KINDS };
