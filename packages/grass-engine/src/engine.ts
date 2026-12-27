import {
  ANIMAL_EGG_COLORS,
  COLUMN_CSS_PX,
  MOW_FLOOR,
  heightFromWorldY,
  type MeadowAnimal,
  type MeadowEcology,
  type WindSpeed,
} from '@ttg/core';
import {
  ANIMAL_MARGIN,
  actorFrame,
  startleActor,
  stepActor,
  stepPlantSpring,
  syncActors,
  type AnimalActor,
  type AnimalMeadow,
  type AnimalPlant,
} from './animals';
import {
  layoutBees,
  layoutBlades,
  layoutWildflowers,
  type BladeLayout,
  type WildflowerLayout,
} from './layout';
import { APPROACH_RADIUS, PIXEL, springStep, targetPose, windAt } from './physics';
import {
  FLOWER_RECIPES,
  GRASS_TONES,
  PLANT_COLORS,
  grassTopPixels,
  wildflowerHeadPixels,
  type RGBA,
} from './plants';
import { animalPixels, hexRgba } from './sprites';
import { bladeProgress, hash01 } from './vary';

const DIRT_H = 2;
const LONG_GRASS_H = 8;
const COL_WORLD = COLUMN_CSS_PX / PIXEL;
const STEP_MS = 1000 / 60;
const IDLE_DRAW_MS = STEP_MS * 2;
const FRAME_TOLERANCE_MS = 2;
const MAX_FRAME_DT = 100;
const MAX_STEPS = 4;

const DAY = GRASS_TONES;
const ROOT = PLANT_COLORS.root;
const STEM = PLANT_COLORS.stem;
const STEM_TIP = PLANT_COLORS.stemTip;
const BEE_BODY = hexRgba('#ffd24a');
const BEE_STRIPE = hexRgba('#2a2418');
const BEE_WING = hexRgba('#fff4b0');
const DIRT = [hexRgba('#5a3a20'), hexRgba('#8a5a32')];
const EGG_SPARK = hexRgba('#fff9e0');
const HEART = hexRgba('#e87880');
const SLEEP = hexRgba('#6b6258');
const HEART_PIXELS = [
  [-1, 2],
  [1, 2],
  [-1, 1],
  [0, 1],
  [1, 1],
  [0, 0],
];
const SLEEP_PIXELS = [
  [-1, 2],
  [0, 2],
  [1, 2],
  [0, 1],
  [-1, 0],
  [0, 0],
  [1, 0],
];

export type EngineMode = 'browse' | 'scissors' | 'hand' | 'place';

export interface GrassOptions {
  columns?: number[];
  coverage?: number;
  seed?: number;
  ecology?: MeadowEcology;
  flowerEvery?: number;
  bees?: number;
  wind?: boolean;
  windSpeed?: WindSpeed;
  fade?: number;
  reducedMotion?: boolean;
  pointer?: 'window' | { x: number; y: number } | null;
  animals?: MeadowAnimal[];
  mode?: EngineMode;
  still?: boolean;
  onMow?: (from: number, to: number, height: number) => void;
  onPull?: (center: number, radius: number) => void;
  onPlaceEgg?: (cssX: number) => void;
}

interface Blade extends BladeLayout, AnimalPlant {
  lean: number;
  flat: number;
  canOcclude: boolean;
}
interface WildFlower extends WildflowerLayout, AnimalPlant {
  lean: number;
  flat: number;
}
interface Bee {
  x: number;
  vx: number;
  base: number;
  phase: number;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  c: RGBA;
  life: number;
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

function sameNums(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

// Compare MeadowEcology by value so deserialized storage snapshots do not rebuild plants.
function ecologyEqual(a: MeadowEcology | undefined, b: MeadowEcology | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.steps === b.steps &&
    a.lastSpreadAt === b.lastSpreadAt &&
    sameNums(a.flowerSpecies, b.flowerSpecies) &&
    sameNums(a.grassSpecies, b.grassSpecies) &&
    sameNums(a.regrowth, b.regrowth)
  );
}

export interface GrassEngine {
  setColumns(columns: number[]): void;
  setEcology(ecology?: MeadowEcology): void;
  setAnimals(animals: MeadowAnimal[]): void;
  setMode(mode: EngineMode): void;
  setPointer(cssX: number | null, cssY?: number): void;
  setReducedMotion(r: boolean): void;
  setWind(wind: WindSpeed): void;
  getColumns(): number[];
  mowAt(cssX: number, cssY: number, prevCssX?: number): void;
  pullAt(cssX: number): void;
  placeEggAt(cssX: number): number | null;
  animalAt(cssX: number, cssY: number): string | null;
  pickupAnimalAt(cssX: number, cssY: number): string | null;
  resize(): void;
  redraw(): void;
  destroy(): void;
  readonly size: { w: number; h: number };
}

/** Create an interactive low-res pixel grass meadow engine on a 2D canvas. */
export function createGrass(canvas: HTMLCanvasElement, options: GrassOptions = {}): GrassEngine {
  const o: Required<
    Omit<GrassOptions, 'onMow' | 'onPull' | 'onPlaceEgg' | 'pointer' | 'columns' | 'ecology'>
  > &
    GrassOptions = {
    coverage: 0.5,
    seed: 11,
    flowerEvery: 30,
    bees: 2,
    wind: true,
    windSpeed: 'gentle',
    fade: 0.5,
    reducedMotion: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
    animals: [],
    mode: 'browse',
    still: false,
    ...options,
  };
  let reduced = o.reducedMotion;
  let windSpeed: WindSpeed = o.windSpeed ?? 'gentle';
  let ecology: MeadowEcology | undefined = o.ecology;
  let columns: number[] = o.columns ?? new Array(64).fill(o.coverage);
  let dirty = new Uint8Array(columns.length);
  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true })!;
  canvas.style.imageRendering = 'pixelated';

  let W = 0;
  let H = 0;
  let img: ImageData;
  let px: Uint8ClampedArray;
  let px32: Uint32Array;
  let foregroundGrass = new Uint8Array(0);
  let dirtBottom: RGBA[] = [];
  let dirtSurface: RGBA[] = [];
  let recordingGrass = false;
  let blades: Blade[] = [];
  let flowers: WildFlower[] = [];
  let bees: Bee[] = [];
  let actors: AnimalActor[] = [];
  const parts: Particle[] = [];
  const scars: { x: number; r: number }[] = [];
  let tick = 0;
  let raf = 0;
  let inFrame = false;
  let lastTime = 0;
  let acc = 0;
  let ptr: { x: number; y: number } | null = null;
  let lastPointerAt = 0;
  let destroyed = false;

  function put(x: number, y: number, c: RGBA, a?: number) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    if (recordingGrass) foregroundGrass[y * W + x] = 1;
    const i = (y * W + x) << 2;
    const alpha = a ?? c[3];
    if (alpha >= 255) {
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
      px[i + 3] = 255;
      return;
    }
    const da = px[i + 3] / 255;
    const sa = alpha / 255;
    const oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    px[i] = (c[0] * sa + px[i] * da * (1 - sa)) / oa;
    px[i + 1] = (c[1] * sa + px[i + 1] * da * (1 - sa)) / oa;
    px[i + 2] = (c[2] * sa + px[i + 2] * da * (1 - sa)) / oa;
    px[i + 3] = oa * 255;
  }

  function colH(x: number) {
    if (!columns.length || !(COL_WORLD > 0)) return 0;
    const i = clamp(Math.floor(x / COL_WORLD), 0, columns.length - 1);
    return columns[i];
  }

  function rebuildPlants() {
    blades = layoutBlades(W, o.seed, ecology).map((b) => ({
      ...b,
      lean: 0,
      flat: 0,
      bend: 0,
      velocity: 0,
      eaten: 0,
      regrowAt: 0,
      canOcclude: b.kind !== 'moss' && hash01(b.x, o.seed + 211) < 0.5,
    }));
    flowers = layoutWildflowers(W, o.seed, o.flowerEvery, ecology).map((f) => ({
      ...f,
      lean: 0,
      flat: 0,
      bend: 0,
      velocity: 0,
      eaten: 0,
      regrowAt: 0,
    }));
    for (const a of actors) {
      if (a.interaction?.plant) {
        a.interaction = undefined;
        a.phase = 'idle';
        a.hopY = 0;
        a.timer = 30;
        a.phaseTotal = 30;
      }
    }
  }

  function build() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(8, Math.ceil((r.width || canvas.clientWidth || 320) / PIXEL));
    H = Math.max(8, Math.ceil((r.height || canvas.clientHeight || 180) / PIXEL));
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;
    img = ctx.createImageData(W, H);
    px = img.data;
    px32 = new Uint32Array(px.buffer);
    foregroundGrass = new Uint8Array(W * H);
    buildDirtCache();
    rebuildPlants();
    bees = layoutBees(W, o.seed, o.bees);
    actors = syncActors(actors, o.animals, W, Date.now());
  }

  /** Compute blade height in world px using per-blade growth curve and species scale. */
  function bladeH(b: Blade) {
    const cov = colH(b.x);
    if (b.kind === 'moss') return cov <= 0.03 ? 0 : cov < 0.15 ? 2 : 3;
    const c = bladeProgress(cov, b);
    if (c <= 0.003) return 0;
    const u = b.u;
    const even = 0.45 + 0.55 * (1 - u);
    let tall: number;
    if (u < 0.05) tall = 0.72 + 0.28 * (1 - u / 0.05);
    else if (u < 0.17) tall = 0.32 + 0.38 * (1 - (u - 0.05) / 0.12);
    else tall = 0.08 + 0.24 * Math.pow(1 - (u - 0.17) / 0.83, 1.2);
    const m = clamp(c * 1.7 - 0.25, 0, 1);
    const hf = (even + (tall - even) * m) * b.heightScale;
    const raw = Math.round(hf * c * (H - DIRT_H) * 0.96);
    const maxH = H - DIRT_H - 1;
    return clamp(Math.max(c <= MOW_FLOOR + 0.001 ? 2 : 3, raw), 0, maxH);
  }

  /** Compute wildflower stem height in world px from species recipe and local coverage. */
  function flowerStem(f: WildFlower) {
    const recipe = FLOWER_RECIPES[f.kind] ?? FLOWER_RECIPES[0];
    const c = colH(f.x);
    if (c < recipe.minCoverage) return 0;
    const frac = recipe.minHeight + (recipe.maxHeight - recipe.minHeight) * f.u;
    const raw = Math.round(frac * f.heightScale * Math.max(c * (H - DIRT_H), 12));
    return clamp(Math.max(5, raw), 5, Math.max(5, H - DIRT_H - 4));
  }

  const animalMeadow: AnimalMeadow = {
    get blades() {
      return blades;
    },
    get flowers() {
      return flowers;
    },
    grassHeight(plant) {
      const b = plant as Blade;
      return b.kind === 'moss' ? 0 : bladeH(b);
    },
    flowerVisible(plant) {
      return flowerStem(plant as WildFlower) > 0;
    },
    onPeck(a) {
      spawn(2, Math.round(a.x) + a.dir * 6, H - DIRT_H - 1, DIRT[1], 2, -0.25, 0.04, 10, 0.3);
    },
    onNibble(plant) {
      const h = bladeH(plant as Blade) - plant.eaten;
      spawn(1, plant.x, H - 1 - Math.min(h, 7), DAY[1].mid, 1, -0.2, 0.04, 12, 0.3);
    },
  };
  const affectingAnimals: AnimalActor[] = [];

  function step(n = 1) {
    for (let s = 0; s < n; s++) {
      tick++;
      affectingAnimals.length = 0;
      for (const a of actors) {
        if (a.hatched && (a.phase === 'move' || (a.interaction?.plant && !a.interaction.approaching)))
          affectingAnimals.push(a);
      }
      for (const b of blades) {
        if (ptr && Math.abs(b.x - ptr.x) <= APPROACH_RADIUS) {
          const p = targetPose(b.x, H - bladeH(b), ptr);
          b.lean = springStep(b.lean, p.lean, reduced);
          b.flat = springStep(b.flat, p.flat, reduced);
        } else if (b.lean !== 0 || b.flat !== 0) {
          b.lean = springStep(b.lean, 0, reduced);
          b.flat = springStep(b.flat, 0, reduced);
        }
        stepPlantSpring(b, affectingAnimals, reduced);
      }
      for (const f of flowers) {
        if (ptr && Math.abs(f.x - ptr.x) <= APPROACH_RADIUS) {
          const p = targetPose(f.x, H - flowerStem(f), ptr);
          f.lean = springStep(f.lean, p.lean, reduced);
          f.flat = springStep(f.flat, p.flat, reduced);
        } else if (f.lean !== 0 || f.flat !== 0) {
          f.lean = springStep(f.lean, 0, reduced);
          f.flat = springStep(f.flat, 0, reduced);
        }
        stepPlantSpring(f, affectingAnimals, reduced);
      }
      for (let q = parts.length - 1; q >= 0; q--) {
        const pt = parts[q];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += pt.g;
        pt.life--;
        if (pt.life <= 0 || pt.y > H + 2) parts.splice(q, 1);
      }
      if (!reduced)
        for (const be of bees) {
          be.x += be.vx;
          if (be.x < 4 || be.x > W - 4) be.vx *= -1;
        }
      const now = Date.now();
      for (const a of actors) {
        const res = stepActor(a, W, now, reduced, Math.random, animalMeadow);
        if (res.justHatched) {
          const cols = ANIMAL_EGG_COLORS[a.kind];
          spawn(5, a.x, H - DIRT_H - 2, hexRgba(cols.shell), 3, -1.6, 0.07, 16, 0.5);
          spawn(3, a.x, H - DIRT_H - 3, EGG_SPARK, 2, -1.9, 0.06, 14, 0.5);
        }
      }
    }
  }
  const bump = (y: number) => (ptr ? Math.max(0, 1 - Math.abs(y - ptr.y) / 18) : 0);
  const wind = (phase: number) => (o.wind ? windAt(tick, phase, reduced, windSpeed) : 0);

  function drawAnimals(behindGrass: boolean) {
    for (const a of actors) {
      if (a.behindGrass !== behindGrass) continue;
      const spr = animalPixels(a.kind, actorFrame(a, tick));
      const cx = Math.round(a.x) + a.wobbleX;
      const ox = cx - (spr.w >> 1);
      const oy = H - DIRT_H - spr.h + 1 - a.hopY;
      const flip = a.phase !== 'egg' && a.dir < 0;
      for (let y = 0; y < spr.h; y++) {
        for (let x = 0; x < spr.w; x++) {
          const sx = flip ? spr.w - 1 - x : x;
          const c = spr.px[y * spr.w + sx];
          if (!c) continue;
          const gx = ox + x;
          const gy = oy + y;
          if (behindGrass && gx >= 0 && gx < W && gy >= 0 && gy < H - DIRT_H && foregroundGrass[gy * W + gx])
            continue;
          put(gx, gy, c);
        }
      }
      const it = a.interaction;
      if (reduced || !it) continue;
      const t = it.elapsed;
      if (it.kind === 'flee') {
        if (it.approaching) {
          put(cx, oy - 4, DIRT[0]);
          put(cx, oy - 3, DIRT[0]);
          put(cx, oy - 1, DIRT[0]);
        }
        continue;
      }
      if (it.approaching) continue;
      let effect: number[][] | undefined;
      let color = HEART;
      if (it.kind === 'visit' && t >= 20 && t < 145) {
        effect = a.kind === 'hedgehog' ? SLEEP_PIXELS : HEART_PIXELS;
        color = a.kind === 'hedgehog' ? SLEEP : HEART;
      }
      if (effect) {
        const baseY = oy - 2 - (Math.floor(t / 30) % 2);
        for (const [dx, dy] of effect) {
          const gx = cx + dx;
          const gy = baseY - dy;
          if (behindGrass && gx >= 0 && gx < W && gy >= 0 && gy < H - DIRT_H && foregroundGrass[gy * W + gx])
            continue;
          put(gx, gy, color);
        }
      }
    }
  }

  function drawStalk(
    x0: number,
    hh: number,
    side: number,
    curve: number,
    cols: (typeof DAY)[number],
    w: number,
    lean: number,
    flat: number,
    bend = 0,
  ): number {
    const big = clamp(hh / (H * 0.5), 0, 1);
    const wsc = 1 + Math.min(hh, 90) / 24;
    const away = lean === 0 ? 0 : Math.sign(lean);
    let tipX = x0;
    for (let k = 0; k < hh; k++) {
      const y = H - 1 - k;
      const t = hh > 1 ? k / (hh - 1) : 0;
      const bp = bump(y);
      const off =
        side * Math.round(t * t * curve) +
        Math.round(w * t * Math.sqrt(t) * wsc) +
        Math.round(lean * bp) +
        Math.round(away * flat * 2.6 * bp) +
        Math.round(bend * t);
      tipX = x0 + off;
      let c = k < 2 ? ROOT : t < 0.34 ? cols.base : hh - k <= 2 ? cols.tip : cols.mid;
      if (hh - k <= 2 && hh > 5) c = cols.tip;
      put(tipX, y, c, 255 * (1 - o.fade * Math.pow(t, 1.2) * big));
    }
    return tipX;
  }

  function drawBlade(b: Blade, fullH: number) {
    const hh = b.eaten > 0 && fullH > 3 ? Math.max(3, fullH - b.eaten) : fullH;
    if (!hh) return;
    const cols = DAY[b.tone % DAY.length];

    if (b.kind === 'moss') {
      const baseY = H - DIRT_H;
      put(b.x - 1, baseY, PLANT_COLORS.mossDark);
      put(b.x, baseY, PLANT_COLORS.mossMid);
      put(b.x + 1, baseY, PLANT_COLORS.mossDark);
      put(b.x, baseY - 1, PLANT_COLORS.mossLight);
      if (hh >= 3) put(b.x + b.side, baseY - 1, PLANT_COLORS.mossMid);
      return;
    }

    const w = wind(b.phase);

    if (b.kind === 'fescue') {
      drawStalk(b.x, hh, 0, 0.3, cols, w, b.lean, b.flat, b.bend);
      if (hh > 3) {
        drawStalk(b.x, Math.max(3, hh - 1), -1, b.curve + 0.8, cols, w, b.lean, b.flat, b.bend);
        drawStalk(b.x, Math.max(3, hh - 2), 1, b.curve + 0.8, cols, w, b.lean, b.flat, b.bend);
      }
      return;
    }

    if (b.kind === 'sedge') {
      drawStalk(b.x, hh, b.side, b.curve, cols, w, b.lean, b.flat, b.bend);
      if (hh > 5) {
        drawStalk(
          b.x,
          Math.max(4, Math.round(hh * 0.78)),
          -b.side,
          b.curve * 0.85,
          cols,
          w,
          b.lean,
          b.flat,
          b.bend,
        );
      }
      return;
    }

    if (b.kind === 'fern') {
      const big = clamp(hh / (H * 0.5), 0, 1);
      const wsc = 1 + Math.min(hh, 90) / 24;
      const away = b.lean === 0 ? 0 : Math.sign(b.lean);
      for (let k = 0; k < hh; k++) {
        const y = H - 1 - k;
        const t = hh > 1 ? k / (hh - 1) : 0;
        const bp = bump(y);
        const off =
          b.side * Math.round(t * t * b.curve) +
          Math.round(w * t * Math.sqrt(t) * wsc) +
          Math.round(b.lean * bp) +
          Math.round(away * b.flat * 2.6 * bp) +
          Math.round(b.bend * t);
        const cx = b.x + off;
        const alpha = 255 * (1 - o.fade * Math.pow(t, 1.2) * big);
        put(cx, y, k < 2 ? ROOT : t > 0.75 ? cols.tip : cols.base, alpha);
        if (k >= 3 && k < hh - 1 && (k & 1) === 1) {
          const span = Math.max(1, Math.round((1 - t * 0.85) * 3));
          for (let d = 1; d <= span; d++) {
            const pc = d === span ? cols.tip : cols.mid;
            put(cx - d, y - (d > 1 ? 1 : 0), pc, alpha);
            put(cx + d, y - (d > 1 ? 1 : 0), pc, alpha);
          }
        }
      }
      return;
    }

    const tipX = drawStalk(b.x, hh, b.side, b.curve, cols, w, b.lean, b.flat, b.bend);
    if (b.kind === 'reed' && fullH >= 14) {
      const top = grassTopPixels('reed', b.side);
      const hy = H - 1 - hh + 2;
      for (const pxOff of top) put(tipX + pxOff.dx, hy + pxOff.dy, pxOff.c);
    } else if (b.kind === 'foxtail' && fullH >= 8) {
      const top = grassTopPixels('foxtail', b.side);
      const hy = H - 1 - hh + 1;
      for (const pxOff of top) put(tipX + pxOff.dx, hy + pxOff.dy, pxOff.c);
    } else if (b.kind === 'wildOats' && fullH >= 10) {
      const top = grassTopPixels('wildOats', b.side);
      const hy = H - 1 - hh + 1;
      for (const pxOff of top) put(tipX + pxOff.dx, hy + pxOff.dy, pxOff.c);
    }
  }

  function drawFlower(f: WildFlower) {
    const st = flowerStem(f);
    if (!st) return;
    const recipe = FLOWER_RECIPES[f.kind] ?? FLOWER_RECIPES[0];
    const w2 = wind(f.phase);
    const branchK = f.branch < recipe.branchChance && st >= 12 ? Math.round(st * 0.58) : -1;
    let lastX = f.x;

    for (let k = 0; k < st; k++) {
      const yy = H - 1 - k;
      const tt = k / st;
      const bp = bump(yy);
      const off =
        f.side * Math.round(tt * tt * recipe.curve * f.curve) +
        Math.round(w2 * tt * Math.sqrt(tt) * (1 + st / 24)) +
        Math.round(f.lean * bp) +
        Math.round(f.bend * tt) +
        (f.lean ? Math.round(Math.sign(f.lean) * f.flat * 2.6 * bp) : 0);
      lastX = f.x + off;
      put(lastX, yy, k < 2 ? ROOT : tt > 0.7 ? STEM_TIP : STEM);

      if (k === Math.round(st * 0.35) && (f.kind === 7 || f.kind === 12 || f.kind === 13)) {
        put(lastX + f.side, yy - 1, STEM_TIP);
        put(lastX - f.side, yy, STEM);
      } else if (k === st >> 1 && f.kind % 2 === 0) {
        put(lastX + f.side, yy - 1, STEM_TIP);
      }

      if (k === branchK) {
        const bs = -f.side;
        put(lastX + bs, yy - 1, STEM_TIP);
        put(lastX + bs * 2, yy - 2, STEM_TIP);
        put(lastX + bs * 2, yy - 3, recipe.budColor);
        put(lastX + bs * 3, yy - 3, recipe.budColor);
      }
    }

    const hy = H - 1 - st;
    const head = wildflowerHeadPixels(f.kind, f.variant);
    for (const pxOff of head) put(lastX + pxOff.dx, hy + pxOff.dy, pxOff.c);
  }

  function draw() {
    px32.fill(0);
    const hasBackgroundAnimals = actors.some((a) => a.behindGrass);
    if (hasBackgroundAnimals) foregroundGrass.fill(0);
    for (const b of blades) {
      const fullH = bladeH(b);
      if (!fullH) continue;
      recordingGrass = hasBackgroundAnimals && b.canOcclude && fullH >= LONG_GRASS_H;
      drawBlade(b, fullH);
    }
    recordingGrass = false;
    for (const f of flowers) drawFlower(f);
    drawDirt();
    drawAnimals(true);
    drawAnimals(false);
    for (const be of bees) {
      const by = H * be.base + (reduced ? 0 : Math.sin(tick * 0.06 + be.phase) * 3);
      if (colH(be.x) < 0.25) continue;
      const bx = be.x | 0;
      const fl = (tick >> 2) & 1;
      put(bx, by, BEE_STRIPE);
      put(bx + 1, by, BEE_BODY);
      put(bx + 2, by, BEE_STRIPE);
      put(bx + 3, by, BEE_BODY);
      put(bx + 1, by - 1 - fl, BEE_WING);
      put(bx + 2, by - 1 - fl, BEE_WING);
    }
    for (const p of parts) put(p.x, p.y, p.c);
    ctx.putImageData(img, 0, 0);
  }

  function buildDirtCache() {
    const seed = o.seed;
    dirtBottom = new Array(W);
    dirtSurface = new Array(W);
    for (let x = 0; x < W; x++) {
      dirtBottom[x] = hash01(x, seed + 3) < 0.08 ? ROOT : DIRT[(x & 7) === 3 ? 1 : 0];
      const u = hash01(x, seed);
      const prev = hash01(x - 1, seed);
      const prev2 = hash01(x - 2, seed);
      const inTuft = u < 0.36 || (prev < 0.36 && u < 0.7) || (prev2 < 0.36 && prev < 0.7 && u < 0.52);
      if (!inTuft) {
        dirtSurface[x] = DIRT[(x + (x >> 2)) & 1];
      } else {
        const g = hash01(x, seed + 17);
        dirtSurface[x] =
          g < 0.2
            ? ROOT
            : g < 0.46
              ? DAY[0].base
              : g < 0.68
                ? DAY[1].mid
                : g < 0.86
                  ? DAY[2].mid
                  : DAY[0].tip;
      }
    }
  }

  /** Footer dirt: always 1-2 world px with irregular grass tufts mixed into soil. */
  function drawDirt() {
    for (let x = 0; x < W; x++) {
      put(x, H - 1, dirtBottom[x]);
      put(x, H - 2, dirtSurface[x]);
    }
    for (let i = scars.length - 1; i >= 0; i--) {
      const sc = scars[i];
      if (colH(sc.x) > 0.06) {
        scars.splice(i, 1);
        continue;
      }
      for (let dx = -sc.r; dx <= sc.r; dx++) {
        put(sc.x + dx, H - 1, DIRT[0]);
        if (Math.abs(dx) < sc.r - 1) put(sc.x + dx, H - 2, DIRT[0]);
      }
    }
  }

  function frame(ts?: number) {
    raf = 0;
    if (destroyed) return;
    if (typeof document !== 'undefined' && document.hidden) {
      lastTime = 0;
      acc = 0;
      return;
    }
    const now = typeof ts === 'number' && Number.isFinite(ts) ? ts : performance.now();
    if (lastTime === 0) {
      lastTime = now;
    } else {
      const dt = clamp(now - lastTime, 0, MAX_FRAME_DT);
      lastTime = now;
      acc += dt;
    }
    const idle = now - lastPointerAt > 1500 && !parts.length;
    const minDraw = idle ? IDLE_DRAW_MS : STEP_MS;
    inFrame = true;
    try {
      if (acc + FRAME_TOLERANCE_MS >= minDraw) {
        const steps = Math.min(MAX_STEPS, Math.floor((acc + FRAME_TOLERANCE_MS) / STEP_MS));
        acc = Math.min(acc - steps * STEP_MS, STEP_MS);
        step(steps);
        draw();
      }
    } finally {
      inFrame = false;
    }
    if (!destroyed && !raf && needsFrames()) raf = requestAnimationFrame(frame);
  }
  function needsFrames() {
    if (o.still) return parts.length > 0;
    if (!reduced && o.wind && windSpeed !== 'off') return true;
    if (!reduced && actors.length > 0) return true;
    if (actors.some((a) => !a.hatched)) return true;
    if (parts.length) return true;
    return blades.some((b) => b.lean !== 0 || b.flat !== 0) || ptr !== null;
  }
  function start() {
    if (!raf && !inFrame && !destroyed && needsFrames()) {
      lastTime = 0;
      raf = requestAnimationFrame(frame);
    }
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastTime = 0;
    acc = 0;
  }

  function onWinMove(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    setPointer(e.clientX - r.left, e.clientY - r.top);
  }
  function onLeave() {
    ptr = null;
    start();
  }
  function setPointer(cx: number | null, cy = 0) {
    ptr = cx == null ? null : { x: cx / PIXEL, y: cy / PIXEL };
    lastPointerAt = performance.now();
    start();
  }
  function onVisibility() {
    if (!document.hidden) start();
    else stop();
  }
  let rt: ReturnType<typeof setTimeout> | undefined;
  function onResize() {
    clearTimeout(rt);
    rt = setTimeout(() => {
      build();
      step(1);
      draw();
      start();
    }, 80);
  }

  function spawn(
    n: number,
    x: number,
    y: number,
    c: RGBA,
    spread: number,
    vy: number,
    g: number,
    life = 24,
    speed = 1,
  ) {
    for (let i = 0; i < n; i++)
      parts.push({
        x: x + (Math.random() - 0.5) * spread,
        y,
        vx: (Math.random() - 0.5) * 0.8 * speed,
        vy: (vy + Math.random() * -0.6) * speed,
        g,
        c,
        life,
      });
    start();
  }

  function setLocalColumnsCss(fromCss: number, toCss: number, value: number) {
    const n = columns.length;
    if (dirty.length !== n) dirty = new Uint8Array(n);
    const a = clamp(Math.floor(Math.min(fromCss, toCss) / COLUMN_CSS_PX), 0, n - 1);
    const b = clamp(Math.floor(Math.max(fromCss, toCss) / COLUMN_CSS_PX), 0, n - 1);
    columns = columns.slice();
    let changed = false;
    for (let i = a; i <= b; i++) {
      const next = Math.min(columns[i], value);
      if (next < columns[i]) {
        dirty[i] = 1;
        changed = true;
      }
      columns[i] = next;
    }
    if (changed) {
      for (const blade of blades) {
        if (blade.x >= fromCss / PIXEL && blade.x <= toCss / PIXEL) {
          blade.eaten = 0;
          blade.regrowAt = 0;
        }
      }
      const source = (fromCss + toCss) / 2 / PIXEL;
      for (const actor of actors) {
        startleActor(actor, fromCss / PIXEL, toCss / PIXEL, source, W, reduced);
      }
      for (const actor of actors) {
        const it = actor.interaction;
        if (it?.plant && it.plant.x >= fromCss / PIXEL && it.plant.x <= toCss / PIXEL) {
          actor.interaction = undefined;
          actor.phase = 'idle';
          actor.hopY = 0;
          actor.timer = 30;
          actor.phaseTotal = 30;
        }
      }
    }
    start();
    draw();
  }

  function mergeIncomingColumns(incoming: number[]): number[] {
    if (incoming.length !== columns.length) {
      dirty = new Uint8Array(incoming.length);
      return incoming.slice();
    }
    const out = incoming.slice();
    for (let i = 0; i < out.length; i++) {
      if (!dirty[i]) continue;
      out[i] = Math.min(out[i], columns[i]);
      if (out[i] <= columns[i] + 1e-6) dirty[i] = 0;
    }
    return out;
  }

  const api: GrassEngine = {
    setColumns(c) {
      columns = mergeIncomingColumns(c);
      start();
      if (o.still) {
        step(1);
        draw();
      }
    },
    setEcology(nextEcology) {
      if (ecologyEqual(nextEcology, ecology)) return;
      ecology = nextEcology;
      if (W > 0) {
        rebuildPlants();
        step(1);
        draw();
      }
      start();
    },
    getColumns() {
      return columns.slice();
    },
    setAnimals(list) {
      o.animals = list;
      if (W > 0) actors = syncActors(actors, list, W, Date.now());
      start();
      if (o.still || reduced) draw();
    },
    setMode(m) {
      o.mode = m;
      start();
    },
    setPointer,
    setReducedMotion(r) {
      reduced = r;
      if (r) {
        step(1);
        draw();
      }
      start();
    },
    setWind(w) {
      windSpeed = w;
      start();
      if (o.still || w === 'off') {
        step(1);
        draw();
      }
    },
    mowAt(cssX, cssY, prevCssX) {
      const x = cssX / PIXEL;
      const y = cssY / PIXEL;
      const r = 4;
      const fromCss = Math.min(cssX, prevCssX ?? cssX) - r * PIXEL;
      const toCss = Math.max(cssX, prevCssX ?? cssX) + r * PIXEL;
      const cut = Math.max(MOW_FLOOR, heightFromWorldY(y, H, DIRT_H));
      const before = colH(x);
      if (before > cut + 0.01) {
        spawn(3, x, Math.min(H - 3, Math.max(2, y)), DAY[1].tip, 6, -1.6, 0.14, 22);
        spawn(2, x, Math.min(H - 3, Math.max(2, y)), DAY[0].mid, 6, -1.2, 0.14, 20);
      }
      setLocalColumnsCss(fromCss, toCss, cut);
      o.onMow?.(fromCss, toCss, cut);
    },
    pullAt(cssX) {
      const x = cssX / PIXEL;
      const r = 4;
      scars.push({ x, r });
      spawn(5, x, H - 3, DIRT[1], 6, -1.8, 0.16, 22);
      spawn(4, x, H - 5, DAY[0].mid, 6, -2.0, 0.14, 24);
      setLocalColumnsCss(cssX - r * PIXEL, cssX + r * PIXEL, 0);
      o.onPull?.(cssX, r * PIXEL);
    },
    placeEggAt(cssX) {
      if (W <= 0) return null;
      const pad = ANIMAL_MARGIN * PIXEL;
      const maxCss = Math.max(pad, W * PIXEL - pad);
      const clamped = clamp(Math.round(cssX), pad, maxCss);
      spawn(4, clamped / PIXEL, H - 3, EGG_SPARK, 2, -1.1, 0.06, 12, 0.5);
      o.onPlaceEgg?.(clamped);
      return clamped;
    },
    animalAt(cssX, cssY) {
      if (W <= 0 || H <= 0) return null;
      const r = canvas.getBoundingClientRect();
      const wx = (cssX - r.left) / PIXEL;
      const wy = (cssY - r.top) / PIXEL;
      let nearby: string | null = null;
      const topFirst = actors
        .slice()
        .reverse()
        .sort((a, b) => Number(a.behindGrass) - Number(b.behindGrass));
      for (const a of topFirst) {
        const spr = animalPixels(a.kind, actorFrame(a, tick));
        const cx = Math.round(a.x) + a.wobbleX;
        const ox = cx - (spr.w >> 1);
        const oy = H - DIRT_H - spr.h + 1 - a.hopY;
        if (wx >= ox && wx < ox + spr.w && wy >= oy && wy < oy + spr.h) return a.id;
        if (!nearby && wx >= ox - 2 && wx < ox + spr.w + 2 && wy >= oy - 2 && wy < oy + spr.h + 2) {
          nearby = a.id;
        }
      }
      return nearby;
    },
    pickupAnimalAt(cssX, cssY) {
      const id = api.animalAt(cssX, cssY);
      if (!id) return null;
      const a = actors.find((item) => item.id === id);
      if (a) spawn(4, a.x, H - DIRT_H - 2, EGG_SPARK, 2, -1.2, 0.06, 12, 0.5);
      return id;
    },
    resize: onResize,
    redraw() {
      step(o.still ? 60 : 1);
      draw();
    },
    destroy() {
      destroyed = true;
      stop();
      removeEventListener('resize', onResize);
      removeEventListener('pointermove', onWinMove);
      document.removeEventListener('visibilitychange', onVisibility);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    },
    get size() {
      return { w: W, h: H };
    },
  };

  build();
  if (o.pointer === 'window') {
    addEventListener('pointermove', onWinMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
  } else if (o.pointer) setPointer(o.pointer.x, o.pointer.y);
  addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);
  step(o.still || (o.pointer && o.pointer !== 'window') ? 60 : 1);
  draw();
  if (!o.still) start();
  return api;
}
