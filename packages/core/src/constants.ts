// Balancing defaults and shared constants. All times in ms unless named otherwise.
export const SCHEMA_VERSION = 3;

// 384 columns cover 3840 CSS px from the left edge, enough for an ultra-wide display.
export const GRASS_COLUMNS = 384;
export const COLUMN_CSS_PX = 10;

// Metres of scrolling that grow the grass from 0 to full at each named speed.
export const SCROLL_METERS_TO_FULL = { slow: 400, normal: 200, fast: 100 } as const;
export const SCROLL_METERS_MIN = 10;
export const SCROLL_METERS_MAX = 10_000;
export const DEFAULT_SCROLL_METERS_TO_FULL = SCROLL_METERS_TO_FULL.normal;

// Dwell times (ms) for break reward cards.
export const REWARD_AUTO_DISMISS_MS = 4000;
export const REWARD_CHOOSE_MS = 15_000;
export const REWARD_CONFIRM_MS = 2000;

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export const MAX_EGGS = 99;
export const MAX_ANIMALS = 24;
export const EGG_HATCH_MS = 2800;
export const STATS_RETENTION_DAYS = 42;

export const REMINDER_INTERVALS = [10, 15, 20, 30, 45, 60] as const;
export const SNOOZE_MS = 5 * MINUTE;
export const BREAK_CARE_MS = 15_000;
export const BREAK_COVERAGE_DROP = 0.2;

export const TICK_INTERVAL_MS = 30_000;
export const MAX_OPEN_GAP_MS = 3 * MINUTE;

export const MOW_FLOOR = 0.04;
export const PULL_FLOOR = 0;

export const ANIMAL_KINDS = ['frog', 'chicken', 'duckling', 'rabbit', 'turtle', 'snail', 'hedgehog'] as const;
export type AnimalKind = (typeof ANIMAL_KINDS)[number];

// Shell and accent colours per animal egg (for hatch particles and UI).
export const ANIMAL_EGG_COLORS: Record<AnimalKind, { shell: string; accent: string }> = {
  frog: { shell: '#82c850', accent: '#3d7c30' },
  chicken: { shell: '#e6c08a', accent: '#a87646' },
  duckling: { shell: '#b4dcfa', accent: '#5e96c8' },
  rabbit: { shell: '#f2c4a8', accent: '#b87c60' },
  turtle: { shell: '#64c09e', accent: '#2c7862' },
  snail: { shell: '#c496f4', accent: '#8052b8' },
  hedgehog: { shell: '#e6be86', accent: '#8c6036' },
};

export const OFFICIAL_ORIGIN = 'https://screamman-ssh.github.io';
export const OFFICIAL_PATH = '/TouchTheGrass/';
export const OFFICIAL_URL = OFFICIAL_ORIGIN + OFFICIAL_PATH;
