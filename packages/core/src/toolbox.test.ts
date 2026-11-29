import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TOOLBOX_POS,
  TOOLBOX_BAND,
  TOOLBOX_PAD,
  isDefaultToolboxPos,
  sanitizeToolboxPos,
  toolboxLayout,
  toolboxPopAlignRight,
  toolboxPosFromCss,
  toolboxSpans,
} from './toolbox';

const box = { w: 88, h: 72 };
const wide = { w: 1280, h: 800 };
const narrow = { w: 800, h: 600 };

describe('toolbox position', () => {
  it('defaults to the bottom-left of the grass band', () => {
    expect(DEFAULT_TOOLBOX_POS).toEqual({ x: 0, y: 0 });
    expect(isDefaultToolboxPos(DEFAULT_TOOLBOX_POS)).toBe(true);
    const layout = toolboxLayout(DEFAULT_TOOLBOX_POS, wide, box);
    expect(layout.left).toBe(TOOLBOX_PAD);
    expect(layout.bottom).toBe(TOOLBOX_PAD);
    expect(layout.x).toBe(0);
    expect(layout.y).toBe(0);
  });

  it('clamps stored fractions and garbage input', () => {
    expect(sanitizeToolboxPos(undefined)).toEqual({ x: 0, y: 0 });
    expect(sanitizeToolboxPos({ x: 1.4, y: -2 })).toEqual({ x: 1, y: 0 });
    expect(sanitizeToolboxPos({ x: 0.25, y: 0.5 })).toEqual({ x: 0.25, y: 0.5 });
    expect(sanitizeToolboxPos({ x: NaN, y: Infinity })).toEqual({ x: 0, y: 0 });
  });

  it('keeps the box inside the viewport and the grass band', () => {
    const laid = toolboxLayout({ x: 1, y: 1 }, wide, box);
    const span = toolboxSpans(wide, box);
    expect(laid.left).toBe(span.maxLeft);
    expect(laid.bottom).toBe(span.maxBottom);
    expect(laid.left + box.w).toBeLessThanOrEqual(wide.w - TOOLBOX_PAD);
    expect(laid.bottom + box.h).toBeLessThanOrEqual(TOOLBOX_BAND);
    expect(laid.bottom).toBeGreaterThanOrEqual(TOOLBOX_PAD);

    const overflow = toolboxPosFromCss(9999, -400, wide, box);
    const clamped = toolboxLayout(overflow, wide, box);
    expect(clamped.left).toBe(span.maxLeft);
    expect(clamped.bottom).toBe(span.minBottom);
  });

  it('persists as a width fraction so a resize keeps the relative place', () => {
    const pos = { x: 0.5, y: 0.25 };
    const a = toolboxLayout(pos, wide, box);
    const b = toolboxLayout(pos, narrow, box);
    expect(a.x).toBeCloseTo(0.5);
    expect(b.x).toBeCloseTo(0.5);
    expect(a.y).toBeCloseTo(0.25);
    expect(b.y).toBeCloseTo(0.25);
    expect(a.left).toBeGreaterThan(b.left);
    const midWide = TOOLBOX_PAD + 0.5 * (wide.w - box.w - 2 * TOOLBOX_PAD);
    expect(a.left).toBeCloseTo(midWide);
  });

  it('maps a pointer CSS position back to the same fractions', () => {
    const start = { x: 0.7, y: 0.4 };
    const laid = toolboxLayout(start, wide, box);
    const round = toolboxPosFromCss(laid.left, laid.bottom, wide, box);
    expect(round.x).toBeCloseTo(start.x);
    expect(round.y).toBeCloseTo(start.y);
  });

  it('flips the pop to the right when it would overflow the viewport', () => {
    expect(toolboxPopAlignRight(20, 372, wide)).toBe(false);
    expect(toolboxPopAlignRight(1000, 372, wide)).toBe(true);
  });
});
