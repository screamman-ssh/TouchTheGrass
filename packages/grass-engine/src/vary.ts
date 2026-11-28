/**
 * Per-blade growth personalities. Each blade has a deterministic delay and power derived from its
 * world x, its height roll `u`, and the meadow seed, so the pattern is stable across reloads and tabs
 * (same size and seed). Neighbouring blades share a clump so growth looks patchy, not noisy: some
 * tufts lead, others lag. The stored column field (and therefore the coverage %) is unchanged.
 */
export interface BladeGrowth {
  /** Coverage the column must reach before this blade starts to show. */
  delay: number;
  /** < 1 leads (grows early), > 1 lags (stays short, then catches up). */
  power: number;
}

/** Deterministic 0..1 hash. Stable for a given (x, salt) pair. */
export function hash01(x: number, salt: number): number {
  let n = Math.imul((x + 1) ^ (salt * 131), 374761393);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Clump width in world pixels — blades this close share most of their delay/power. */
export const GROWTH_CLUMP = 6;

export function bladeGrowthTraits(x: number, u: number, seed: number): BladeGrowth {
  const clump = hash01(Math.floor(x / GROWTH_CLUMP), seed + 91);
  const self = hash01(Math.imul(x | 0, 13) + Math.round(u * 1000), seed + 53);
  const mix = clump * 0.72 + self * 0.28;
  // Square the mix so a few clumps lag a lot while most start reasonably soon.
  const delay = mix * mix * 0.32;
  const power = Math.exp(Math.log(0.48) + (Math.log(2.4) - Math.log(0.48)) * mix);
  return { delay, power };
}

/** Map a column's 0..1 coverage to this blade's personal 0..1 height. Exact 0 and 1 stay exact. */
export function bladeProgress(coverage: number, traits: BladeGrowth): number {
  if (coverage <= 0) return 0;
  if (coverage >= 1) return 1;
  if (coverage <= traits.delay) return 0;
  const u = (coverage - traits.delay) / (1 - traits.delay);
  const p = Math.pow(u, traits.power);
  return p < 0 ? 0 : p > 1 ? 1 : p;
}
