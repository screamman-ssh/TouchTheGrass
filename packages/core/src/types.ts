import type { FlowerKind } from './constants';

export type Locale = 'en' | 'th';
export type Tool = 'off' | 'scissors' | 'hand' | 'can';
/** How strongly the meadow sways. Off is still. Default is Gentle (slower than the original port). */
export const WIND_SPEEDS = ['off', 'calm', 'gentle', 'breezy'] as const;
export type WindSpeed = (typeof WIND_SPEEDS)[number];
export const DEFAULT_WIND: WindSpeed = 'gentle';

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
  /** Toolbox left position as a 0..1 fraction of the travel range (survives resize). */
  toolboxX: number;
  /** Toolbox height within the ground band, 0..1 (0 = bottom). */
  toolboxY: number;
}

export interface GrassState {
  /** Height field, 0..1 per column. */
  columns: number[];
  /** Epoch ms of the last growth apply. */
  updatedAt: number;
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
}

export interface TtgState {
  settings: Settings;
  grassState: GrassState;
  garden: Garden;
  statsDaily: Record<string, DailyStats>;
  meta: Meta;
}
