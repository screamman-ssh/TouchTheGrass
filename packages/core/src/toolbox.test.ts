import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TOOLBOX_POS,
  TOOLBOX_PAD,
  isDefaultToolboxPos,
  sanitizeToolboxPos,
  toolboxClampDrag,
  toolboxDragSpans,
  toolboxFallStep,
  toolboxFallToRest,
  toolboxLayout,
  toolboxPopAlignRight,
  toolboxPosFromCss,
  toolboxSpans,
} from './toolbox';

const box = { w: 88, h: 72 };
const wide = { w: 1280, h: 800 };
const narrow = { w: 800, h: 600 };

describe('toolbox position', () => {
  it('defaults to the bottom-left, resting on the grass', () => {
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

  it('ignores stored y at rest so the crate always sits on the grass', () => {
    const laid = toolboxLayout({ x: 1, y: 1 }, wide, box);
    const span = toolboxSpans(wide, box);
    expect(laid.left).toBe(span.maxLeft);
    expect(laid.bottom).toBe(span.restBottom);
    expect(laid.y).toBe(0);
    expect(laid.left + box.w).toBeLessThanOrEqual(wide.w - TOOLBOX_PAD);
  });

  it('lets a drag travel the full viewport, then clamps to the inset', () => {
    const drag = toolboxDragSpans(wide, box);
    expect(drag.maxBottom).toBeGreaterThan(200);
    expect(drag.maxBottom).toBe(wide.h - box.h - TOOLBOX_PAD);
    const mid = toolboxClampDrag(400, 300, wide, box);
    expect(mid.left).toBe(400);
    expect(mid.bottom).toBe(300);
    const overflow = toolboxClampDrag(9999, -400, wide, box);
    expect(overflow.left).toBe(drag.maxLeft);
    expect(overflow.bottom).toBe(drag.minBottom);
    const top = toolboxClampDrag(10, 9999, wide, box);
    expect(top.bottom).toBe(drag.maxBottom);
  });

  it('persists horizontal place as a width fraction; rest y is always the grass', () => {
    const pos = { x: 0.5, y: 0 };
    const a = toolboxLayout(pos, wide, box);
    const b = toolboxLayout(pos, narrow, box);
    expect(a.x).toBeCloseTo(0.5);
    expect(b.x).toBeCloseTo(0.5);
    expect(a.bottom).toBe(TOOLBOX_PAD);
    expect(b.bottom).toBe(TOOLBOX_PAD);
    expect(a.left).toBeGreaterThan(b.left);
    const midWide = TOOLBOX_PAD + 0.5 * (wide.w - box.w - 2 * TOOLBOX_PAD);
    expect(a.left).toBeCloseTo(midWide);
  });

  it('maps a pointer CSS position back to the same horizontal fraction', () => {
    const start = { x: 0.7, y: 0 };
    const laid = toolboxLayout(start, wide, box);
    const round = toolboxPosFromCss(laid.left, laid.bottom, wide, box);
    expect(round.x).toBeCloseTo(start.x);
    expect(round.y).toBeCloseTo(0);
  });

  it('flips the pop to the right when it would overflow the viewport', () => {
    expect(toolboxPopAlignRight(20, 372, wide)).toBe(false);
    expect(toolboxPopAlignRight(1000, 372, wide)).toBe(true);
  });
});

describe('toolbox gravity settle', () => {
  const rest = TOOLBOX_PAD;

  it('falls from mid-air onto the grass and settles there', () => {
    const end = toolboxFallToRest(400, rest);
    expect(end.settled).toBe(true);
    expect(end.bottom).toBe(rest);
    expect(end.vy).toBe(0);
  });

  it('bounces once before settling when dropped from a height', () => {
    let s = { bottom: 400, vy: 0, settled: false };
    const dt = 1 / 60;
    let crossed = 0;
    let prev = s.bottom;
    for (let i = 0; i < 300 && !s.settled; i++) {
      s = toolboxFallStep(s.bottom, s.vy, rest, dt);
      if (prev > rest + 1 && s.bottom === rest && s.vy > 0) crossed++;
      prev = s.bottom;
    }
    expect(crossed).toBeGreaterThanOrEqual(1);
    expect(s.settled).toBe(true);
    expect(s.bottom).toBe(rest);
  });

  it('snaps to the grass without bounce when reduced motion is set', () => {
    const step = toolboxFallStep(400, -200, rest, 1 / 60, true);
    expect(step).toEqual({ bottom: rest, vy: 0, settled: true });
    const end = toolboxFallToRest(400, rest, { reduced: true });
    expect(end).toEqual({ bottom: rest, vy: 0, settled: true });
  });
});
