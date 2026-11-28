/**
 * Cursor parting, wind and spring stepping — the portfolio-site grassPhysics model (SPEC §10).
 * All distances are in world pixels (1 world px = PIXEL CSS px).
 */
export const PIXEL = 5;
export const APPROACH_RADIUS = 12;
export const CONTACT_RADIUS = 5;
export const SPRING_STIFFNESS = 0.22;
export const WIND_AMPLITUDE = 1;
export const MAX_APPROACH_LEAN = 1.5;
export const MAX_CONTACT_LEAN = 2;
export const WIND_SPEED = 0.054;
/** Lean gain so the parting reads at full-viewport scale (blades are much taller than the portfolio strip). */
export const LEAN_GAIN = 1.9;

export interface Pose {
  lean: number;
  flat: number;
}

/** Linear falloff: 1 at distance 0, 0 at radius r and beyond. */
export function falloff(d: number, r: number): number {
  if (r <= 0 || d >= r) return 0;
  if (d <= 0) return 1;
  return 1 - d / r;
}

/**
 * Target pose of a blade rooted at world x `bladeX` whose tip is at world y `tipY`, for a pointer at
 * (px, py). Blades lean away inside APPROACH_RADIUS and also flatten inside CONTACT_RADIUS. A vertical
 * falloff applies when the pointer is above the tip.
 */
export function targetPose(bladeX: number, tipY: number, ptr: { x: number; y: number } | null): Pose {
  if (!ptr) return { lean: 0, flat: 0 };
  const dx = bladeX - ptr.x;
  const ad = Math.abs(dx);
  if (ad > APPROACH_RADIUS) return { lean: 0, flat: 0 };
  if (ptr.y < tipY - APPROACH_RADIUS) return { lean: 0, flat: 0 };
  const vf = ptr.y >= tipY ? 1 : falloff(tipY - ptr.y, APPROACH_RADIUS);
  const away = dx === 0 ? 1 : Math.sign(dx);
  const ap = falloff(ad, APPROACH_RADIUS) * vf;
  const co = falloff(ad, CONTACT_RADIUS) * vf;
  return { lean: away * (ap * MAX_APPROACH_LEAN + co * MAX_CONTACT_LEAN) * LEAN_GAIN, flat: co };
}

/** Ease `cur` toward `target`. With reduced motion the spring snaps. */
export function springStep(cur: number, target: number, reduced = false, k = SPRING_STIFFNESS): number {
  if (reduced) return target;
  const next = cur + (target - cur) * k;
  return Math.abs(target - next) < 1e-3 ? target : next;
}

/** Sine wind offset for a blade phase at frame `tick`. Zero with reduced motion. */
export function windAt(tick: number, phase: number, reduced = false): number {
  return reduced ? 0 : Math.sin(tick * WIND_SPEED + phase) * WIND_AMPLITUDE;
}
