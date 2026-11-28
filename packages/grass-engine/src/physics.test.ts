import { describe, expect, it } from 'vitest';
import {
  APPROACH_RADIUS,
  CONTACT_RADIUS,
  falloff,
  springStep,
  targetPose,
  windAt,
  SPRING_STIFFNESS,
  WIND_PRESETS,
} from './physics';

describe('grass physics', () => {
  it('falloff is 1 at the centre and 0 at the radius', () => {
    expect(falloff(0, 12)).toBe(1);
    expect(falloff(6, 12)).toBeCloseTo(0.5);
    expect(falloff(12, 12)).toBe(0);
  });

  it('blades lean away from the pointer inside the approach radius', () => {
    const right = targetPose(10, 50, { x: 6, y: 60 });
    const left = targetPose(2, 50, { x: 6, y: 60 });
    expect(right.lean).toBeGreaterThan(0);
    expect(left.lean).toBeLessThan(0);
    expect(targetPose(10 + APPROACH_RADIUS + 1, 50, { x: 10, y: 60 })).toEqual({ lean: 0, flat: 0 });
  });

  it('flattens only inside the contact radius', () => {
    expect(targetPose(10, 50, { x: 10 + CONTACT_RADIUS - 1, y: 60 }).flat).toBeGreaterThan(0);
    expect(targetPose(10, 50, { x: 10 + CONTACT_RADIUS + 1, y: 60 }).flat).toBe(0);
  });

  it('ignores a pointer far above the blade tip', () => {
    expect(targetPose(10, 50, { x: 10, y: 50 - APPROACH_RADIUS - 1 })).toEqual({ lean: 0, flat: 0 });
  });

  it('springs ease with stiffness 0.22 and snap with reduced motion', () => {
    expect(springStep(0, 1)).toBeCloseTo(SPRING_STIFFNESS);
    expect(springStep(0, 1, true)).toBe(1);
  });

  it('wind stays within amplitude and stops with reduced motion or Wind: Off', () => {
    for (const wind of ['calm', 'gentle', 'breezy'] as const) {
      const cap = WIND_PRESETS[wind].amplitude;
      for (let t = 0; t < 200; t += 7)
        expect(Math.abs(windAt(t, 0.3, false, wind))).toBeLessThanOrEqual(cap + 1e-9);
    }
    expect(windAt(42, 1, true)).toBe(0);
    expect(windAt(42, 1, false, 'off')).toBe(0);
  });

  it('Gentle is slower than Breezy, and both are slower than the original 0.054 port', () => {
    expect(WIND_PRESETS.gentle.speed).toBeLessThan(WIND_PRESETS.breezy.speed);
    expect(WIND_PRESETS.breezy.speed).toBeLessThan(0.054);
    expect(WIND_PRESETS.calm.speed).toBeLessThan(WIND_PRESETS.gentle.speed);
    // Advance until Breezy completes a quarter-cycle; Gentle should still be earlier in its cycle.
    const q = Math.PI / 2 / WIND_PRESETS.breezy.speed;
    expect(windAt(q, 0, false, 'breezy')).toBeCloseTo(WIND_PRESETS.breezy.amplitude, 5);
    expect(Math.abs(windAt(q, 0, false, 'gentle'))).toBeLessThan(WIND_PRESETS.gentle.amplitude * 0.8);
  });
});
