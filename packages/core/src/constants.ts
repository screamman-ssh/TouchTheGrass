/** Balancing defaults (SPEC §9). All times in ms unless named otherwise. */
export const SCHEMA_VERSION = 2;

/** Number of columns in the stored grass height field.
 * Columns are anchored to the left edge of the viewport: column 0 starts at CSS x = 0,
 * and each column covers `COLUMN_CSS_PX` CSS pixels. A wider tab simply reveals more
 * columns to the right; a narrower tab shows a prefix of the same field. 384 columns
 * cover 3840 CSS px, enough for an ultra-wide display. */
export const GRASS_COLUMNS = 384;
/** CSS pixels covered by one stored grass column, measured from the left edge. */
export const COLUMN_CSS_PX = 10;

/** Metres of scrolling that grow the grass from 0 to full at each named speed.
 * Normal (the default) is 200 m. Saved preset ids keep their names across rate changes. */
export const SCROLL_METERS_TO_FULL = { slow: 400, normal: 200, fast: 100 } as const;
/** Allowed range for a custom metres-to-full value (integers). */
export const SCROLL_METERS_MIN = 10;
export const SCROLL_METERS_MAX = 10_000;
export const DEFAULT_SCROLL_METERS_TO_FULL = SCROLL_METERS_TO_FULL.normal;

/** Default dwell (ms) of the random-pick seed reward card before it auto-dismisses. */
export const REWARD_AUTO_DISMISS_MS = 4000;
/** Time the user has to pick a flower in choose mode before we pick for them. */
export const REWARD_CHOOSE_MS = 15_000;
/** Dwell of the short “+1 Daisy seed” confirmation after a choose-mode auto-pick. */
export const REWARD_CONFIRM_MS = 2000;

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export const MAX_SEEDS = 99;
export const MAX_PLOTS = 12;
export const STATS_RETENTION_DAYS = 42;

/** Browser-closed time needed to move a flower one stage forward. */
export const STAGE_AWAY_MS = 8 * HOUR;
/** Reminder interval choices, in minutes. */
export const REMINDER_INTERVALS = [10, 15, 20, 30, 45, 60] as const;
/** Snooze after dismissing a reminder. */
export const SNOOZE_MS = 5 * MINUTE;
/** A care session of this length counts as a qualifying break. */
export const BREAK_CARE_MS = 15_000;
/** …or a cut that lowers average coverage by at least this much. */
export const BREAK_COVERAGE_DROP = 0.2;

/** The background alarm fires every 30 s. A gap longer than this between ticks means the browser
 * was closed or the machine slept, so that time is NOT counted as browser-open (grass freezes). */
export const TICK_INTERVAL_MS = 30_000;
export const MAX_OPEN_GAP_MS = 3 * MINUTE;

/** Floor height left by the scissors (stubble) and by the hand (bare patch). */
export const MOW_FLOOR = 0.04;
export const PULL_FLOOR = 0;

export const FLOWER_KINDS = [
  'poppy',
  'daisy',
  'cornflower',
  'cosmos',
  'marigold',
  'lavender',
  'clover',
] as const;
export type FlowerKind = (typeof FLOWER_KINDS)[number];

/** Petal / centre colours per kind (from the engine BLOOM palette). */
export const FLOWER_COLORS: Record<FlowerKind, { petal: string; center: string }> = {
  poppy: { petal: '#e05040', center: '#ffd24a' },
  daisy: { petal: '#fff4b0', center: '#e05040' },
  cornflower: { petal: '#7eb4f0', center: '#ffd24a' },
  cosmos: { petal: '#e878c0', center: '#fff4b0' },
  marigold: { petal: '#ffd24a', center: '#e05040' },
  lavender: { petal: '#c070f0', center: '#ffd24a' },
  clover: { petal: '#48a838', center: '#ffd24a' },
};

export const OFFICIAL_ORIGIN = 'https://screamman-ssh.github.io';
export const OFFICIAL_PATH = '/TouchTheGrass/';
export const OFFICIAL_URL = OFFICIAL_ORIGIN + OFFICIAL_PATH;
