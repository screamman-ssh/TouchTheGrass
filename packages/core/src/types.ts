import type { FlowerKind } from './constants';

export type Locale = 'en' | 'th';
export type Tool = 'off' | 'scissors' | 'hand' | 'can';
/** How strongly the meadow sways. Off is still. Default is Gentle (slower than the original port). */
export const WIND_SPEEDS = ['off', 'calm', 'gentle', 'breezy'] as const;
export type WindSpeed = (typeof WIND_SPEEDS)[number];
export const DEFAULT_WIND: WindSpeed = 'gentle';

/** What drives grass growth. */
export const GROWTH_MODES = ['scrolling', 'screentime', 'paused'] as const;
export type GrowthMode = (typeof GROWTH_MODES)[number];
export const DEFAULT_GROWTH_MODE: GrowthMode = 'scrolling';

/** How quickly grass grows in scrolling mode (metres of scrolling to full cover). */
export const SCROLL_GROWTH_SPEEDS = ['slow', 'normal', 'fast', 'custom'] as const;
export type ScrollGrowthSpeed = (typeof SCROLL_GROWTH_SPEEDS)[number];
export const DEFAULT_SCROLL_GROWTH_SPEED: ScrollGrowthSpeed = 'normal';

/** How a seed earned from a break is assigned a flower kind. */
export const SEED_PICKS = ['random', 'choose'] as const;
export type SeedPick = (typeof SEED_PICKS)[number];
export const DEFAULT_SEED_PICK: SeedPick = 'random';

/** Size of the on-page tool cursor. Small is the original 32 px; Medium (64 px) is the default. */
export const TOOL_SIZES = ['small', 'medium', 'large', 'xl'] as const;
export type ToolSize = (typeof TOOL_SIZES)[number];
export const DEFAULT_TOOL_SIZE: ToolSize = 'medium';

export interface Settings {
  growthMinutesToFull: number;
  reminderMinutes: number;
  reminderEnabled: boolean;
  overlayEnabled: boolean;
  /** Master switch for the whole extension. When false, no overlay, tracking, reminders or seed earning. */
  extensionEnabled: boolean;
  excludedHosts: string[];
  locale: Locale;
  /** Sway speed of the grass. Off keeps the meadow still. */
  wind: WindSpeed;
  /** What causes the grass to grow. */
  growthMode: GrowthMode;
  /** How a break-reward seed is assigned a flower kind. Default is a random (fewest-first) pick. */
  seedPick: SeedPick;
  /** Toolbox left position as a 0..1 fraction of the travel range (survives resize). */
  toolboxX: number;
  /** Ignored at rest (the crate always settles on the grass). Kept so a mid-drag persist is harmless. */
  toolboxY: number;
  /** Show today's scroll-distance readout on the on-page toolbox. Popup always shows today + total. */
  showScrollDistance: boolean;
  /** Scroll-mode growth speed. Missing values migrate to Normal; saved preset ids keep their names. */
  scrollGrowthSpeed: ScrollGrowthSpeed;
  /** Metres of scrolling to full cover when speed is Custom. Ignored for named presets. */
  scrollMetersToFull: number;
  /** Size of the tool cursor sprite on the page. */
  toolSize: ToolSize;
}

export interface MeadowEcology {
  /** Dominant wildflower species index per ecological patch. */
  flowerSpecies: number[];
  /** Dominant secondary grass species index per ecological patch. */
  grassSpecies: number[];
  /** Disturbance counter per patch, incremented when cut or pulled low. */
  regrowth: number[];
  /** Number of ecological spread steps applied so far. */
  steps: number;
  /** Epoch ms of the last ecological spread step. */
  lastSpreadAt: number;
}

export interface GrassState {
  /** Height field, 0..1 per column. Column 0 is the left edge of the screen. */
  columns: number[];
  /** Epoch ms of the last growth apply. */
  updatedAt: number;
  /** Meadow layout seed. Blade placement and wildflowers hash this with world-x so every tab agrees. */
  seed: number;
  /** Per-patch ecological state for gentle wild species spreading and regrowth. */
  ecology?: MeadowEcology;
}

export type FlowerStage = 'seed' | 'sprout' | 'bloom';

export interface Plot {
  id: number;
  species: FlowerKind | null;
  plantedAt: number;
  stage: FlowerStage;
  /** Away time accumulated toward the next stage. */
  awayMs: number;
  /** Local date key (YYYY-MM-DD) of the last watering. */
  lastWateredOn: string | null;
  wilted: boolean;
  /** True after a flower was lost; the plot is free again. */
  gone: boolean;
}

export interface Garden {
  seeds: Record<FlowerKind, number>;
  plots: Plot[];
}

export interface DailyStats {
  date: string;
  browserMinutes: number;
  breaks: number;
  seedsEarned: number;
  mowSeconds: number;
  pullCount: number;
  /** CSS pixels scrolled today (absolute, all tabs). */
  scrollPx: number;
}

export interface Meta {
  schemaVersion: number;
  installedAt: number;
  lastTickAt: number;
  /** Browser-open time since the last reminder / break / snooze. */
  reminderOpenMs: number;
  lastReminderAt: number;
  /** A reminder is waiting to be shown / acknowledged. */
  reminderDue: boolean;
  /** Seeds earned from a break, waiting for the user to pick a kind on the reward card. */
  pendingRewards: number;
  lastAwayStartedAt: number;
  /** Currently selected tool, mirrored between the on-page toolbox and the popup. */
  tool: Tool;
  /** Selected seed kind while planting (tool must be 'off'). */
  seed: FlowerKind | null;
  /** Last flower kind awarded by a break (for the random-pick celebration card). */
  lastClaimedKind: FlowerKind | null;
  /** Epoch ms of that award; 0 if none / dismissed. */
  lastClaimedAt: number;
  /** Lifetime CSS pixels scrolled (survives daily-stat pruning). */
  scrollPxTotal: number;
}

export interface TtgState {
  settings: Settings;
  grassState: GrassState;
  garden: Garden;
  statsDaily: Record<string, DailyStats>;
  meta: Meta;
}
