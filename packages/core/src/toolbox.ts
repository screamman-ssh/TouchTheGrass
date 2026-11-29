import { clamp01 } from './growth';

/** Inset from the viewport edges, in CSS pixels. */
export const TOOLBOX_PAD = 10;
/** @deprecated The crate can be dragged anywhere; this is no longer a travel limit. */
export const TOOLBOX_BAND = 120;
/** Stored fractions: 0,0 is the bottom-left rest position on the grass. */
export const DEFAULT_TOOLBOX_POS: ToolboxPos = { x: 0, y: 0 };

/** Downward acceleration while the crate falls back onto the grass, in CSS px/s². */
export const TOOLBOX_GRAVITY = 2800;
/** Velocity kept after hitting the grass, as a fraction (small bounce). */
export const TOOLBOX_BOUNCE = 0.42;
/** Settle when the impact speed is below this (px/s). */
export const TOOLBOX_SETTLE_VY = 80;

export interface ToolboxPos {
  /** 0..1 along the viewport width, 0 = left. */
  x: number;
  /** Kept for compatibility; the rest position is always the grass (y = 0). */
  y: number;
}

export interface ToolboxViewport {
  w: number;
  h: number;
}

export interface ToolboxBox {
  w: number;
  h: number;
}

export interface ToolboxLayout {
  left: number;
  bottom: number;
  x: number;
  y: number;
}

export interface ToolboxFall {
  /** CSS `bottom`, in px. */
  bottom: number;
  /** Vertical velocity in px/s, positive = upward (increasing `bottom`). */
  vy: number;
  settled: boolean;
}

function clampNum(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? clamp01(v) : fallback;
}

export function sanitizeToolboxPos(raw: unknown): ToolboxPos {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_TOOLBOX_POS };
  const r = raw as { x?: unknown; y?: unknown };
  return { x: clampNum(r.x), y: clampNum(r.y) };
}

export function isDefaultToolboxPos(pos: ToolboxPos): boolean {
  return pos.x === 0 && pos.y === 0;
}

/** Horizontal travel range and the rest bottom (on the grass / dirt line). */
export function toolboxSpans(
  viewport: ToolboxViewport,
  box: ToolboxBox,
  pad = TOOLBOX_PAD,
): { minLeft: number; maxLeft: number; minBottom: number; maxBottom: number; restBottom: number } {
  const minLeft = pad;
  const maxLeft = Math.max(minLeft, viewport.w - box.w - pad);
  const restBottom = pad;
  return { minLeft, maxLeft, minBottom: restBottom, maxBottom: restBottom, restBottom };
}

/** Clamp while the crate is being dragged: anywhere in the viewport, with a small inset. */
export function toolboxDragSpans(
  viewport: ToolboxViewport,
  box: ToolboxBox,
  pad = TOOLBOX_PAD,
): { minLeft: number; maxLeft: number; minBottom: number; maxBottom: number } {
  const minLeft = pad;
  const maxLeft = Math.max(minLeft, viewport.w - box.w - pad);
  const minBottom = pad;
  const maxBottom = Math.max(minBottom, viewport.h - box.h - pad);
  return { minLeft, maxLeft, minBottom, maxBottom };
}

export function toolboxClampDrag(
  left: number,
  bottom: number,
  viewport: ToolboxViewport,
  box: ToolboxBox,
  pad = TOOLBOX_PAD,
): { left: number; bottom: number } {
  const s = toolboxDragSpans(viewport, box, pad);
  return {
    left: Math.min(s.maxLeft, Math.max(s.minLeft, left)),
    bottom: Math.min(s.maxBottom, Math.max(s.minBottom, bottom)),
  };
}

/** Map stored 0..1 x to a CSS left, with the crate resting on the grass. */
export function toolboxLayout(
  pos: ToolboxPos,
  viewport: ToolboxViewport,
  box: ToolboxBox,
  pad = TOOLBOX_PAD,
): ToolboxLayout {
  const { minLeft, maxLeft, restBottom } = toolboxSpans(viewport, box, pad);
  const spanX = maxLeft - minLeft;
  const x = clamp01(pos.x);
  const left = minLeft + x * spanX;
  return {
    left,
    bottom: restBottom,
    x: spanX === 0 ? 0 : (left - minLeft) / spanX,
    y: 0,
  };
}

/** Convert a desired CSS left/bottom (e.g. from a pointer) to stored fractions, clamped to the drag area. */
export function toolboxPosFromCss(
  left: number,
  bottom: number,
  viewport: ToolboxViewport,
  box: ToolboxBox,
  pad = TOOLBOX_PAD,
): ToolboxPos {
  const s = toolboxDragSpans(viewport, box, pad);
  const spanX = s.maxLeft - s.minLeft;
  const spanY = s.maxBottom - s.minBottom;
  return {
    x: spanX === 0 ? 0 : clamp01((left - s.minLeft) / spanX),
    y: spanY === 0 ? 0 : clamp01((bottom - s.minBottom) / spanY),
  };
}

/** One physics step of the crate falling back onto the grass. `dt` is in seconds. */
export function toolboxFallStep(
  bottom: number,
  vy: number,
  restBottom: number,
  dt: number,
  reduced = false,
): ToolboxFall {
  if (!(dt > 0) || !Number.isFinite(dt))
    return { bottom, vy, settled: Math.abs(bottom - restBottom) <= 0.5 && Math.abs(vy) < TOOLBOX_SETTLE_VY };
  if (reduced) return { bottom: restBottom, vy: 0, settled: true };
  let v = vy - TOOLBOX_GRAVITY * dt;
  let b = bottom + v * dt;
  if (b <= restBottom) {
    b = restBottom;
    if (Math.abs(v) < TOOLBOX_SETTLE_VY) return { bottom: b, vy: 0, settled: true };
    v = -v * TOOLBOX_BOUNCE;
    if (Math.abs(v) < TOOLBOX_SETTLE_VY) return { bottom: b, vy: 0, settled: true };
  }
  return { bottom: b, vy: v, settled: false };
}

/** Integrate until the crate settles on the grass (for tests and reduced-motion snap). */
export function toolboxFallToRest(
  bottom: number,
  restBottom: number,
  opts: { reduced?: boolean; dt?: number; maxSteps?: number } = {},
): ToolboxFall {
  const dt = opts.dt ?? 1 / 60;
  const maxSteps = opts.maxSteps ?? 600;
  let state: ToolboxFall = { bottom, vy: 0, settled: false };
  if (opts.reduced) return { bottom: restBottom, vy: 0, settled: true };
  for (let i = 0; i < maxSteps; i++) {
    state = toolboxFallStep(state.bottom, state.vy, restBottom, dt, false);
    if (state.settled) return state;
  }
  return { ...state, bottom: restBottom, vy: 0, settled: true };
}

/** Whether the toolbox pop should align to the right so it stays on screen. */
export function toolboxPopAlignRight(
  left: number,
  popWidth: number,
  viewport: ToolboxViewport,
  pad = TOOLBOX_PAD,
): boolean {
  return left + popWidth > viewport.w - pad;
}
