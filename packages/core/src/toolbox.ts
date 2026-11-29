import { clamp01 } from './growth';

/** Inset from the viewport edges, in CSS pixels. */
export const TOOLBOX_PAD = 10;
/** The grass/ground band the toolbox may travel in, measured up from the bottom, in CSS pixels. */
export const TOOLBOX_BAND = 120;
/** Stored fractions: 0,0 is the bottom-left of the allowed band (default). */
export const DEFAULT_TOOLBOX_POS: ToolboxPos = { x: 0, y: 0 };

export interface ToolboxPos {
  /** 0..1 along the ground band, 0 = left. */
  x: number;
  /** 0..1 within the ground band, 0 = bottom. */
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

/** Horizontal and vertical travel ranges (px) for a box in this viewport. */
export function toolboxSpans(
  viewport: ToolboxViewport,
  box: ToolboxBox,
  pad = TOOLBOX_PAD,
  band = TOOLBOX_BAND,
): { minLeft: number; maxLeft: number; minBottom: number; maxBottom: number } {
  const safeBand = Math.max(0, Math.min(band, Math.max(0, viewport.h)));
  const minLeft = pad;
  const maxLeft = Math.max(minLeft, viewport.w - box.w - pad);
  const minBottom = pad;
  const maxBottom = Math.max(minBottom, safeBand - box.h);
  return { minLeft, maxLeft, minBottom, maxBottom };
}

/** Map stored 0..1 fractions to a CSS left/bottom, clamped to the grass band and viewport. */
export function toolboxLayout(
  pos: ToolboxPos,
  viewport: ToolboxViewport,
  box: ToolboxBox,
  pad = TOOLBOX_PAD,
  band = TOOLBOX_BAND,
): ToolboxLayout {
  const { minLeft, maxLeft, minBottom, maxBottom } = toolboxSpans(viewport, box, pad, band);
  const spanX = maxLeft - minLeft;
  const spanY = maxBottom - minBottom;
  const x = clamp01(pos.x);
  const y = clamp01(pos.y);
  const left = minLeft + x * spanX;
  const bottom = minBottom + y * spanY;
  return {
    left,
    bottom,
    x: spanX === 0 ? 0 : (left - minLeft) / spanX,
    y: spanY === 0 ? 0 : (bottom - minBottom) / spanY,
  };
}

/** Convert a desired CSS left/bottom (e.g. from a pointer) to stored fractions, clamped. */
export function toolboxPosFromCss(
  left: number,
  bottom: number,
  viewport: ToolboxViewport,
  box: ToolboxBox,
  pad = TOOLBOX_PAD,
  band = TOOLBOX_BAND,
): ToolboxPos {
  const { minLeft, maxLeft, minBottom, maxBottom } = toolboxSpans(viewport, box, pad, band);
  const spanX = maxLeft - minLeft;
  const spanY = maxBottom - minBottom;
  return {
    x: spanX === 0 ? 0 : clamp01((left - minLeft) / spanX),
    y: spanY === 0 ? 0 : clamp01((bottom - minBottom) / spanY),
  };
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
