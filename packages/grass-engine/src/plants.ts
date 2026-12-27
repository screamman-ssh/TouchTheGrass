import { hexRgba } from './sprites';

export type RGBA = [number, number, number, number];

export interface PixelOffset {
  dx: number;
  dy: number;
  c: RGBA;
}

export const GRASS_KINDS = [
  'meadow',
  'fescue',
  'foxtail',
  'wildOats',
  'sedge',
  'reed',
  'fern',
  'moss',
] as const;
export type GrassKind = (typeof GRASS_KINDS)[number];

export const SECONDARY_GRASS_KINDS: readonly GrassKind[] = [
  'fescue',
  'foxtail',
  'wildOats',
  'sedge',
  'reed',
  'fern',
  'moss',
];

export const WILDFLOWER_KINDS = [
  'poppy',
  'daisy',
  'cornflower',
  'cosmos',
  'marigold',
  'lavender',
  'clover',
  'tulip',
  'bluebell',
  'dandelion',
  'buttercup',
  'violet',
  'sunflower',
  'wildLily',
] as const;
export type WildflowerKind = (typeof WILDFLOWER_KINDS)[number];

export const GRASS_TONES = [
  { base: hexRgba('#1a4a24'), mid: hexRgba('#2f7a38'), tip: hexRgba('#6ec848') },
  { base: hexRgba('#145028'), mid: hexRgba('#3a9848'), tip: hexRgba('#7ed45a') },
  { base: hexRgba('#1c5c2c'), mid: hexRgba('#48a838'), tip: hexRgba('#8ae05e') },
  { base: hexRgba('#184834'), mid: hexRgba('#2e7a56'), tip: hexRgba('#62b080') },
] as const;

export const PLANT_COLORS = {
  root: hexRgba('#145028'),
  stem: hexRgba('#145028'),
  stemTip: hexRgba('#2a9040'),
  cattailDark: hexRgba('#5a3a20'),
  cattailMid: hexRgba('#8a5a32'),
  plumeGold: hexRgba('#c8b458'),
  plumeTip: hexRgba('#e8d888'),
  mossDark: hexRgba('#1a4a24'),
  mossMid: hexRgba('#2f7a38'),
  mossLight: hexRgba('#6ec848'),
  poppy: hexRgba('#e05040'),
  daisy: hexRgba('#fff4b0'),
  cornflower: hexRgba('#7eb4f0'),
  cosmos: hexRgba('#e878c0'),
  marigold: hexRgba('#ffd24a'),
  marigoldWarm: hexRgba('#e0a020'),
  lavender: hexRgba('#c070f0'),
  lavenderLight: hexRgba('#dcb0ff'),
  clover: hexRgba('#48a838'),
  cloverBloom: hexRgba('#f2c8d8'),
  tulip: hexRgba('#f08068'),
  bluebell: hexRgba('#7eb4f0'),
  bluebellLight: hexRgba('#b4d4ff'),
  dandelionPuff: hexRgba('#ece8d0'),
  violet: hexRgba('#9a68e0'),
  sunflowerCenter: hexRgba('#5a3a20'),
  lilyWarm: hexRgba('#f0a060'),
  gold: hexRgba('#ffd24a'),
  cream: hexRgba('#fff4b0'),
  redCenter: hexRgba('#e05040'),
} as const;

export interface GrassRecipe {
  minScale: number;
  maxScale: number;
  curve: number;
  toneBias?: number;
}

export const GRASS_RECIPES: Record<GrassKind, GrassRecipe> = {
  meadow: { minScale: 0.82, maxScale: 1.14, curve: 1.7 },
  fescue: { minScale: 0.42, maxScale: 0.64, curve: 1.4, toneBias: 3 },
  foxtail: { minScale: 0.72, maxScale: 1.04, curve: 1.1 },
  wildOats: { minScale: 0.86, maxScale: 1.18, curve: 2.8 },
  sedge: { minScale: 0.62, maxScale: 0.92, curve: 3.4 },
  reed: { minScale: 0.96, maxScale: 1.32, curve: 0.5, toneBias: 3 },
  fern: { minScale: 0.58, maxScale: 0.88, curve: 1.2 },
  moss: { minScale: 0.1, maxScale: 0.16, curve: 0 },
};

export interface FlowerRecipe {
  minHeight: number;
  maxHeight: number;
  minCoverage: number;
  curve: number;
  branchChance: number;
  budColor: RGBA;
}

export const FLOWER_RECIPES: readonly FlowerRecipe[] = [
  {
    minHeight: 0.34,
    maxHeight: 0.64,
    minCoverage: 0.18,
    curve: 1.4,
    branchChance: 0.1,
    budColor: PLANT_COLORS.poppy,
  },
  {
    minHeight: 0.28,
    maxHeight: 0.56,
    minCoverage: 0.16,
    curve: 1.2,
    branchChance: 0.15,
    budColor: PLANT_COLORS.daisy,
  },
  {
    minHeight: 0.38,
    maxHeight: 0.68,
    minCoverage: 0.18,
    curve: 1.5,
    branchChance: 0.2,
    budColor: PLANT_COLORS.cornflower,
  },
  {
    minHeight: 0.44,
    maxHeight: 0.76,
    minCoverage: 0.2,
    curve: 1.8,
    branchChance: 0.35,
    budColor: PLANT_COLORS.cosmos,
  },
  {
    minHeight: 0.3,
    maxHeight: 0.56,
    minCoverage: 0.18,
    curve: 1.0,
    branchChance: 0.15,
    budColor: PLANT_COLORS.marigold,
  },
  {
    minHeight: 0.48,
    maxHeight: 0.82,
    minCoverage: 0.2,
    curve: 0.8,
    branchChance: 0.1,
    budColor: PLANT_COLORS.lavender,
  },
  {
    minHeight: 0.18,
    maxHeight: 0.34,
    minCoverage: 0.12,
    curve: 0.9,
    branchChance: 0,
    budColor: PLANT_COLORS.cloverBloom,
  },
  {
    minHeight: 0.32,
    maxHeight: 0.58,
    minCoverage: 0.18,
    curve: 0.7,
    branchChance: 0,
    budColor: PLANT_COLORS.tulip,
  },
  {
    minHeight: 0.4,
    maxHeight: 0.7,
    minCoverage: 0.2,
    curve: 2.6,
    branchChance: 0,
    budColor: PLANT_COLORS.bluebell,
  },
  {
    minHeight: 0.24,
    maxHeight: 0.5,
    minCoverage: 0.15,
    curve: 1.0,
    branchChance: 0,
    budColor: PLANT_COLORS.marigold,
  },
  {
    minHeight: 0.26,
    maxHeight: 0.52,
    minCoverage: 0.16,
    curve: 1.5,
    branchChance: 0.45,
    budColor: PLANT_COLORS.marigold,
  },
  {
    minHeight: 0.18,
    maxHeight: 0.36,
    minCoverage: 0.14,
    curve: 1.2,
    branchChance: 0.15,
    budColor: PLANT_COLORS.violet,
  },
  {
    minHeight: 0.58,
    maxHeight: 0.9,
    minCoverage: 0.24,
    curve: 0.6,
    branchChance: 0,
    budColor: PLANT_COLORS.marigold,
  },
  {
    minHeight: 0.5,
    maxHeight: 0.82,
    minCoverage: 0.22,
    curve: 1.4,
    branchChance: 0.3,
    budColor: PLANT_COLORS.cream,
  },
];

const headCache = new Map<number, readonly PixelOffset[]>();
const grassTopCache = new Map<string, readonly PixelOffset[]>();

/** Build and cache chunky pixel offsets for a wildflower head by species and variant. */
export function wildflowerHeadPixels(kind: number, variant: number): readonly PixelOffset[] {
  const v = variant & 1;
  const key = (kind << 1) | v;
  const hit = headCache.get(key);
  if (hit) return hit;

  const p: PixelOffset[] = [];
  const add = (dx: number, dy: number, c: RGBA) => p.push({ dx, dy, c });
  const C = PLANT_COLORS;

  switch (kind) {
    case 0:
      add(0, 0, C.gold);
      add(-1, 0, C.poppy);
      add(1, 0, C.poppy);
      add(0, 1, C.poppy);
      add(-1, -1, C.poppy);
      add(1, -1, C.poppy);
      if (v) add(0, -1, C.poppy);
      break;
    case 1:
      add(0, 0, v ? C.gold : C.redCenter);
      add(-1, 0, C.daisy);
      add(1, 0, C.daisy);
      add(0, -1, C.daisy);
      add(0, 1, C.daisy);
      if (v) {
        add(-2, 0, C.daisy);
        add(2, 0, C.daisy);
      }
      break;
    case 2:
      add(0, 0, C.gold);
      add(-1, 0, C.cornflower);
      add(1, 0, C.cornflower);
      add(-1, -1, C.cornflower);
      add(1, -1, C.cornflower);
      add(0, -2, C.cornflower);
      add(v ? -2 : 2, -1, C.bluebellLight);
      break;
    case 3:
      add(0, 0, C.cream);
      add(-1, -1, C.cosmos);
      add(1, -1, C.cosmos);
      add(-1, 1, C.cosmos);
      add(1, 1, C.cosmos);
      if (v) {
        add(0, -1, C.cosmos);
        add(0, 1, C.cosmos);
      }
      break;
    case 4:
      add(0, 0, C.redCenter);
      add(-1, 0, C.marigold);
      add(1, 0, C.marigold);
      add(0, -1, C.marigold);
      add(0, 1, C.marigoldWarm);
      add(-1, -1, C.cream);
      add(1, -1, C.marigold);
      break;
    case 5:
      add(0, 0, C.lavender);
      add(-1, 0, C.lavender);
      add(0, -1, C.lavenderLight);
      add(1, -1, C.lavender);
      add(0, -2, C.lavender);
      add(-1, -2, C.lavenderLight);
      add(0, -3, C.lavenderLight);
      if (v) add(1, -3, C.lavender);
      break;
    case 6:
      add(0, 0, C.cloverBloom);
      add(-1, 0, C.cloverBloom);
      add(1, 0, C.cream);
      add(0, -1, C.cream);
      add(-1, 1, C.clover);
      add(1, 1, C.clover);
      break;
    case 7:
      add(0, 0, C.tulip);
      add(-1, 0, C.tulip);
      add(1, 0, C.tulip);
      add(-1, -1, C.tulip);
      add(1, -1, C.tulip);
      add(0, -1, C.gold);
      add(-1, -2, C.tulip);
      add(1, -2, C.tulip);
      break;
    case 8: {
      const s = v ? 1 : -1;
      add(0, 0, C.stemTip);
      add(s, 0, C.bluebell);
      add(s, 1, C.bluebellLight);
      add(s * 2, 1, C.bluebell);
      add(s * 2, 2, C.bluebellLight);
      add(0, 2, C.bluebell);
      break;
    }
    case 9:
      if (!v) {
        add(0, 0, C.dandelionPuff);
        add(-1, 0, C.cream);
        add(1, 0, C.cream);
        add(0, -1, C.cream);
        add(0, 1, C.dandelionPuff);
        add(-1, -1, C.dandelionPuff);
        add(1, -1, C.dandelionPuff);
      } else {
        add(0, 0, C.marigoldWarm);
        add(-1, 0, C.marigold);
        add(1, 0, C.marigold);
        add(0, -1, C.marigold);
        add(-1, -1, C.marigold);
        add(1, -1, C.marigold);
      }
      break;
    case 10:
      add(0, 0, C.marigold);
      add(-1, -1, C.marigold);
      add(1, -1, C.marigold);
      add(0, -1, C.marigoldWarm);
      if (v) add(0, 1, C.marigold);
      break;
    case 11:
      add(0, 0, C.gold);
      add(-1, -1, C.violet);
      add(1, -1, C.violet);
      add(-1, 0, C.violet);
      add(1, 0, C.violet);
      add(0, 1, C.lavender);
      break;
    case 12:
      add(0, 0, C.sunflowerCenter);
      add(1, 0, C.sunflowerCenter);
      add(0, -1, C.sunflowerCenter);
      add(1, -1, C.sunflowerCenter);
      add(-1, 0, C.marigold);
      add(-1, -1, C.marigold);
      add(2, 0, C.marigold);
      add(2, -1, C.marigold);
      add(0, -2, C.marigold);
      add(1, -2, C.marigold);
      add(0, 1, C.marigoldWarm);
      add(1, 1, C.marigoldWarm);
      break;
    default:
      add(0, 0, C.lilyWarm);
      add(-1, 0, C.cream);
      add(1, 0, C.cream);
      add(-2, -1, C.cream);
      add(2, -1, C.cream);
      add(0, -1, C.cream);
      add(0, -2, C.cream);
      if (v) add(0, 1, C.lilyWarm);
      break;
  }

  headCache.set(key, p);
  return p;
}

/** Build and cache top accent offsets for specialized grass species (reed, foxtail, wildOats). */
export function grassTopPixels(kind: GrassKind, side: number): readonly PixelOffset[] {
  const s = side >= 0 ? 1 : -1;
  const key = kind + ':' + s;
  const hit = grassTopCache.get(key);
  if (hit) return hit;

  const p: PixelOffset[] = [];
  const C = PLANT_COLORS;
  if (kind === 'reed') {
    p.push(
      { dx: 0, dy: -2, c: C.stemTip },
      { dx: 0, dy: -1, c: C.stemTip },
      { dx: 0, dy: 0, c: C.cattailDark },
      { dx: 0, dy: 1, c: C.cattailMid },
      { dx: 0, dy: 2, c: C.cattailDark },
      { dx: 0, dy: 3, c: C.cattailMid },
      { dx: s, dy: 1, c: C.cattailDark },
      { dx: s, dy: 2, c: C.cattailMid },
    );
  } else if (kind === 'foxtail') {
    p.push(
      { dx: 0, dy: -1, c: C.plumeTip },
      { dx: 0, dy: 0, c: C.plumeGold },
      { dx: s, dy: 0, c: C.plumeTip },
      { dx: 0, dy: 1, c: C.plumeGold },
      { dx: -s, dy: 1, c: C.plumeGold },
      { dx: 0, dy: 2, c: C.plumeGold },
      { dx: s, dy: 2, c: C.plumeTip },
    );
  } else if (kind === 'wildOats') {
    p.push(
      { dx: s, dy: 0, c: C.plumeTip },
      { dx: s, dy: 1, c: C.plumeGold },
      { dx: s * 2, dy: 1, c: C.plumeTip },
      { dx: -s, dy: 2, c: C.plumeGold },
      { dx: s, dy: 3, c: C.plumeGold },
    );
  }

  grassTopCache.set(key, p);
  return p;
}
