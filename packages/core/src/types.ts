import type { AnimalKind } from './constants';

export type Locale = 'en' | 'th';
export type Tool = 'off' | 'scissors' | 'hand';

export const WIND_SPEEDS = ['off', 'calm', 'gentle', 'breezy'] as const;
export type WindSpeed = (typeof WIND_SPEEDS)[number];
export const DEFAULT_WIND: WindSpeed = 'gentle';

export const GROWTH_MODES = ['scrolling', 'screentime', 'paused'] as const;
export type GrowthMode = (typeof GROWTH_MODES)[number];
export const DEFAULT_GROWTH_MODE: GrowthMode = 'scrolling';

export const SCROLL_GROWTH_SPEEDS = ['slow', 'normal', 'fast', 'custom'] as const;
export type ScrollGrowthSpeed = (typeof SCROLL_GROWTH_SPEEDS)[number];
export const DEFAULT_SCROLL_GROWTH_SPEED: ScrollGrowthSpeed = 'normal';

export const EGG_PICKS = ['random', 'choose'] as const;
export type EggPick = (typeof EGG_PICKS)[number];
export const DEFAULT_EGG_PICK: EggPick = 'random';

export const TOOL_SIZES = ['small', 'medium', 'large', 'xl'] as const;
export type ToolSize = (typeof TOOL_SIZES)[number];
export const DEFAULT_TOOL_SIZE: ToolSize = 'medium';

export interface Settings {
  growthMinutesToFull: number;
  reminderMinutes: number;
  reminderEnabled: boolean;
  overlayEnabled: boolean;
  extensionEnabled: boolean;
  excludedHosts: string[];
  locale: Locale;
  wind: WindSpeed;
  growthMode: GrowthMode;
  eggPick: EggPick;
  toolboxX: number;
  toolboxY: number;
  showScrollDistance: boolean;
  scrollGrowthSpeed: ScrollGrowthSpeed;
  scrollMetersToFull: number;
  toolSize: ToolSize;
}

export interface MeadowEcology {
  flowerSpecies: number[];
  grassSpecies: number[];
  regrowth: number[];
  steps: number;
  lastSpreadAt: number;
}

export interface GrassState {
  columns: number[];
  updatedAt: number;
  seed: number;
  ecology?: MeadowEcology;
}

export interface MeadowAnimal {
  id: string;
  kind: AnimalKind;
  // Horizontal position in CSS px from the left edge.
  x: number;
  placedAt: number;
  hatchedAt: number;
}

export interface Meadow {
  eggs: Record<AnimalKind, number>;
  animals: MeadowAnimal[];
}

export interface DailyStats {
  date: string;
  browserMinutes: number;
  breaks: number;
  eggsEarned: number;
  mowSeconds: number;
  pullCount: number;
  scrollPx: number;
}

export interface Meta {
  schemaVersion: number;
  installedAt: number;
  lastTickAt: number;
  reminderOpenMs: number;
  lastReminderAt: number;
  reminderDue: boolean;
  pendingRewards: number;
  lastAwayStartedAt: number;
  tool: Tool;
  egg: AnimalKind | null;
  lastClaimedKind: AnimalKind | null;
  lastClaimedAt: number;
  scrollPxTotal: number;
}

export interface TtgState {
  settings: Settings;
  grassState: GrassState;
  meadow: Meadow;
  statsDaily: Record<string, DailyStats>;
  meta: Meta;
}
