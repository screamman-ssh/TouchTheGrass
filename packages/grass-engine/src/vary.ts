import { hash01 } from '@ttg/core';

export { hash01 };

/** Per-blade growth curve traits so tufts lead or lag naturally. */
export interface BladeGrowth {
  delay: number;
  power: number;
}

export const GROWTH_CLUMP = 6;

/** Deterministic growth delay and speed exponent for a blade at world-x. */
export function bladeGrowthTraits(x: number, u: number, seed: number): BladeGrowth {
  const clump = hash01(Math.floor(x / GROWTH_CLUMP), seed + 91);
  const self = hash01(Math.imul(x | 0, 13) + Math.round(u * 1000), seed + 53);
  const mix = clump * 0.72 + self * 0.28;
  const delay = mix * mix * 0.32;
  const power = Math.exp(Math.log(0.48) + (Math.log(2.4) - Math.log(0.48)) * mix);
  return { delay, power };
}

/** Map a column's 0..1 coverage to this blade's personal 0..1 height. */
export function bladeProgress(coverage: number, traits: BladeGrowth): number {
  if (coverage <= 0) return 0;
  if (coverage >= 1) return 1;
  if (coverage <= traits.delay) return 0;
  const u = (coverage - traits.delay) / (1 - traits.delay);
  const p = Math.pow(u, traits.power);
  return p < 0 ? 0 : p > 1 ? 1 : p;
}
