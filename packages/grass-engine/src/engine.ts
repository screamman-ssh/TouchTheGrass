/**
 * TouchTheGrass grass engine — Canvas 2D, low-res ImageData world buffer (1 world px = PIXEL CSS px),
 * imageSmoothingEnabled = false. Ported from the portfolio-site GrassOverlay and extended so the grass
 * grows from a ground strip to the full viewport, driven by a stored column height field.
 */
import {
  COLUMN_CSS_PX,
  FLOWER_KINDS,
  MOW_FLOOR,
  heightFromWorldY,
  type FlowerKind,
  type PlotStatus,
  type WindSpeed,
} from '@ttg/core';
import { layoutBees, layoutBlades, layoutWildflowers } from './layout';
import { PIXEL, springStep, targetPose, windAt } from './physics';
import { hexRgba, plantPixels } from './sprites';
import { bladeProgress, hash01 } from './vary';

type RGBA = [number, number, number, number];
const DIRT_H = 2;
const COL_WORLD = COLUMN_CSS_PX / PIXEL;

const DAY = [
  { base: hexRgba('#1a4a24'), mid: hexRgba('#2f7a38'), tip: hexRgba('#6ec848') },
  { base: hexRgba('#145028'), mid: hexRgba('#3a9848'), tip: hexRgba('#7ed45a') },
  { base: hexRgba('#1c5c2c'), mid: hexRgba('#48a838'), tip: hexRgba('#8ae05e') },
];
const ROOT = hexRgba('#145028');
const BLOOM = FLOWER_KINDS.map((k, i) => {
  const c = {
    poppy: ['#e05040', '#ffd24a'],
    daisy: ['#fff4b0', '#e05040'],
    cornflower: ['#7eb4f0', '#ffd24a'],
    cosmos: ['#e878c0', '#fff4b0'],
    marigold: ['#ffd24a', '#e05040', '#fff4b0'],
    lavender: ['#c070f0', '#ffd24a'],
    clover: ['#48a838', '#ffd24a', '#e05040'],
  }[k];
  return { petal: hexRgba(c[0]), center: hexRgba(c[1]), accent: c[2] ? hexRgba(c[2]) : null, i };
});
const STEM = hexRgba('#145028');
const STEM_TIP = hexRgba('#2a9040');
const BEE_BODY = hexRgba('#ffd24a');
const BEE_STRIPE = hexRgba('#2a2418');
const BEE_WING = hexRgba('#fff4b0');
const DIRT = [hexRgba('#5a3a20'), hexRgba('#8a5a32')];
const SUN = hexRgba('#ffd24a');
const SUN_DARK = hexRgba('#e0a020');
const WATER = hexRgba('#7eb4f0');
const WATER_DARK = hexRgba('#3a78a0');

export type EngineMode = 'browse' | 'scissors' | 'hand' | 'can' | 'plant';

export interface OverlayPlot {
  id: number;
  /** World-x of the plot centre, in world pixels from the left edge (1 world px = PIXEL CSS px). */
  x: number;
  kind: FlowerKind | null;
  stage: 'seed' | 'sprout' | 'bloom';
  status: PlotStatus;
}

export interface GrassOptions {
  /** Height field 0..1 per column. */
  columns?: number[];
  /** Used when `columns` is not given: a uniform height. */
  coverage?: number;
  seed?: number;
  flowerEvery?: number;
  bees?: number;
  wind?: boolean;
  /** Sway speed from settings. Off is still. Ignored when `wind` is false. */
  windSpeed?: WindSpeed;
  fade?: number;
  reducedMotion?: boolean;
  /** 'window' tracks the pointer on window (works while the canvas ignores clicks). */
  pointer?: 'window' | { x: number; y: number } | null;
  plots?: OverlayPlot[];
  mode?: EngineMode;
  /** Draw a single static frame (previews). */
  still?: boolean;
  onMow?: (from: number, to: number, height: number) => void;
  onPull?: (center: number, radius: number) => void;
  onWater?: (plotId: number | null) => void;
  onPlant?: (plotId: number) => void;
}

interface Blade {
  x: number;
  u: number;
  side: number;
  tone: number;
  phase: number;
  lean: number;
  flat: number;
  delay: number;
  power: number;
}
interface WildFlower {
  x: number;
  kind: number;
  u: number;
  phase: number;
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

export interface GrassEngine {
  setColumns(columns: number[]): void;
  setPlots(plots: OverlayPlot[]): void;
  setMode(mode: EngineMode): void;
  setPointer(cssX: number | null, cssY?: number): void;
  setReducedMotion(r: boolean): void;
  setWind(wind: WindSpeed): void;
  /** Current height field (copy). */
  getColumns(): number[];
  /** Tool gestures, in CSS px relative to the canvas. */
  mowAt(cssX: number, cssY: number, prevCssX?: number): void;
  pullAt(cssX: number): void;
  waterAt(cssX: number, cssY: number): number | null;
  plantAt(cssX: number): number | null;
  nearestPlot(cssX: number, free: boolean): OverlayPlot | null;
  resize(): void;
  redraw(): void;
  destroy(): void;
  readonly size: { w: number; h: number };
}

export function createGrass(canvas: HTMLCanvasElement, options: GrassOptions = {}): GrassEngine {
  const o: Required<Omit<GrassOptions, 'onMow' | 'onPull' | 'onWater' | 'onPlant' | 'pointer' | 'columns'>> &
    GrassOptions = {
    coverage: 0.5,
    seed: 11,
    flowerEvery: 30,
    bees: 2,
    wind: true,
    windSpeed: 'gentle',
    fade: 0.5,
    reducedMotion: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
    plots: [],
    mode: 'browse',
    still: false,
    ...options,
  };
  let reduced = o.reducedMotion;
  let windSpeed: WindSpeed = o.windSpeed ?? 'gentle';
  let columns: number[] = o.columns ?? new Array(64).fill(o.coverage);
  // Columns we cut/pulled locally, not yet acknowledged by a storage snapshot.
  let dirty = new Uint8Array(columns.length);
  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true })!;
  canvas.style.imageRendering = 'pixelated';

  let W = 0;
  let H = 0;
  let img: ImageData;
  let px: Uint8ClampedArray;
  let blades: Blade[] = [];
  let flowers: WildFlower[] = [];
  let bees: Bee[] = [];
  const parts: Particle[] = [];
  const scars: { x: number; r: number }[] = [];
  let tick = 0;
  let raf = 0;
  let ptr: { x: number; y: number } | null = null;
  let lastPointerAt = 0;
  let skip = false;
  let destroyed = false;

  function put(x: number, y: number, c: RGBA, a?: number) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) << 2;
    const alpha = a ?? c[3];
    if (alpha >= 255) {
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
      px[i + 3] = 255;
      return;
    }
    // simple "over" blend so faded tips mix with blades behind them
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

  function build() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(8, Math.ceil((r.width || canvas.clientWidth || 320) / PIXEL));
    H = Math.max(8, Math.ceil((r.height || canvas.clientHeight || 180) / PIXEL));
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;
    img = ctx.createImageData(W, H);
    px = img.data;
    blades = layoutBlades(W, o.seed).map((b) => ({ ...b, lean: 0, flat: 0 }));
    flowers = layoutWildflowers(W, o.seed, o.flowerEvery).map((f) => ({ ...f, lean: 0, flat: 0 }));
    bees = layoutBees(W, o.seed, o.bees);
  }

  /** Blade height in world px. Young grass is even; as it grows a short meadow, a mid layer and a few
   * tall reeds split out so the upper half stays mostly see-through. */
  function bladeH(b: Blade) {
    const c = bladeProgress(colH(b.x), b);
    if (c <= 0.003) return 0;
    const u = b.u;
    const even = 0.45 + 0.55 * (1 - u);
    let tall: number;
    if (u < 0.05) tall = 0.72 + 0.28 * (1 - u / 0.05);
    else if (u < 0.17) tall = 0.32 + 0.38 * (1 - (u - 0.05) / 0.12);
    else tall = 0.08 + 0.24 * Math.pow(1 - (u - 0.17) / 0.83, 1.2);
    const m = clamp(c * 1.7 - 0.25, 0, 1);
    const hf = even + (tall - even) * m;
    return Math.max(c <= MOW_FLOOR + 0.001 ? 2 : 3, Math.round(hf * c * (H - DIRT_H) * 0.98));
  }
  function flowerStem(f: WildFlower) {
    const c = colH(f.x);
    if (c < 0.18) return 0;
    return Math.max(7, Math.round((0.28 + 0.6 * f.u) * Math.max(c * H, 12)));
  }

  function step(n = 1) {
    for (let s = 0; s < n; s++) {
      tick++;
      for (const b of blades) {
        const p = targetPose(b.x, H - bladeH(b), ptr);
        b.lean = springStep(b.lean, p.lean, reduced);
        b.flat = springStep(b.flat, p.flat, reduced);
      }
      for (const f of flowers) {
        const p = targetPose(f.x, H - flowerStem(f), ptr);
        f.lean = springStep(f.lean, p.lean, reduced);
        f.flat = springStep(f.flat, p.flat, reduced);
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
    }
  }
  const bump = (y: number) => (ptr ? Math.max(0, 1 - Math.abs(y - ptr.y) / 18) : 0);
  const wind = (phase: number) => (o.wind ? windAt(tick, phase, reduced, windSpeed) : 0);

  function drawPlots() {
    for (const p of o.plots) {
      const cx = Math.round(p.x);
      // plot marker: small darker soil specks in the strip (sun-coloured when it is a planting target)
      const target = o.mode === 'plant' && (p.status === 'empty' || p.status === 'lost');
      const speck = target ? SUN_DARK : DIRT[0];
      put(cx - 1, H - 1, speck);
      put(cx, H - 1, target ? SUN : DIRT[0]);
      put(cx + 1, H - 1, speck);
      if (!p.kind || p.status === 'empty' || p.status === 'lost') continue;
      const stage = p.status === 'wilted' ? 'wilt' : p.stage;
      const spr = plantPixels(stage, p.kind);
      const ox = cx - (spr.w >> 1);
      const oy = H - DIRT_H - spr.h + 1;
      const sway = stage === 'bloom' ? Math.round(wind(p.id * 1.7) * 0.6) : 0;
      for (let y = 0; y < spr.h; y++)
        for (let x = 0; x < spr.w; x++) {
          const c = spr.px[y * spr.w + x];
          if (c) put(ox + x + (y < spr.h * 0.5 ? sway : 0), oy + y, c);
        }
      if (p.status === 'thirsty' || p.status === 'wilted') {
        // thirsty marker: a small water drop above the plant (text labels live in the garden view)
        const ty = oy - 5;
        put(cx, ty, WATER_DARK);
        put(cx - 1, ty + 1, WATER_DARK);
        put(cx, ty + 1, WATER);
        put(cx + 1, ty + 1, WATER_DARK);
        put(cx - 1, ty + 2, WATER_DARK);
        put(cx, ty + 2, WATER);
        put(cx + 1, ty + 2, WATER_DARK);
        put(cx, ty + 3, WATER_DARK);
      }
    }
  }

  function draw() {
    px.fill(0);
    for (const b of blades) {
      const hh = bladeH(b);
      if (!hh) continue;
      const cols = DAY[b.tone];
      const big = clamp(hh / (H * 0.5), 0, 1);
      const wsc = 1 + Math.min(hh, 90) / 24;
      const w = wind(b.phase);
      const away = b.lean === 0 ? 0 : Math.sign(b.lean);
      for (let k = 0; k < hh; k++) {
        const y = H - 1 - k;
        const t = hh > 1 ? k / (hh - 1) : 0;
        const bp = bump(y);
        const off =
          b.side * Math.round(t * t * 1.7) +
          Math.round(w * Math.pow(t, 1.5) * wsc) +
          Math.round(b.lean * bp) +
          Math.round(away * b.flat * 2.6 * bp);
        let c = k < 2 ? ROOT : t < 0.34 ? cols.base : hh - k <= 2 ? cols.tip : cols.mid;
        if (hh - k <= 2 && hh > 5) c = cols.tip;
        put(b.x + off, y, c, 255 * (1 - o.fade * Math.pow(t, 1.2) * big));
      }
    }
    for (const f of flowers) {
      const st = flowerStem(f);
      if (!st) continue;
      const bl = BLOOM[f.kind];
      const w2 = wind(f.phase);
      let lastX = f.x;
      for (let k = 0; k < st; k++) {
        const yy = H - 1 - k;
        const tt = k / st;
        const bp = bump(yy);
        const off =
          Math.round(w2 * Math.pow(tt, 1.5) * (1 + st / 24)) +
          Math.round(f.lean * bp) +
          (f.lean ? Math.round(Math.sign(f.lean) * f.flat * 2.6 * bp) : 0);
        lastX = f.x + off;
        put(lastX, yy, k < 2 ? ROOT : tt > 0.7 ? STEM_TIP : STEM);
        if (k === st >> 1 && f.kind % 2 === 0) put(lastX + 1, yy - 1, STEM_TIP);
      }
      const hy = H - 1 - st;
      put(lastX, hy, bl.center);
      put(lastX - 1, hy, bl.petal);
      put(lastX + 1, hy, bl.petal);
      put(lastX, hy - 1, bl.petal);
      put(lastX, hy + 1, bl.petal);
      if (bl.accent) {
        put(lastX - 1, hy - 1, bl.accent);
        put(lastX + 1, hy - 1, bl.accent);
      }
    }
    drawDirt();
    drawPlots();
    for (const be of bees) {
      const by = H * be.base + (reduced ? 0 : Math.sin(tick * 0.06 + be.phase) * 3);
      if (colH(be.x) < 0.25) continue; // bees only visit taller grass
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

  /** Footer dirt: always 1–2 world px. Bottom row soil (rare root fleck); the surface row mixes irregular
   * grass tufts in varied greens with soil showing through, so it never reads as a flat bar. */
  function drawDirt() {
    const seed = o.seed;
    const surface = (x: number): RGBA => {
      const u = hash01(x, seed);
      const prev = hash01(x - 1, seed);
      const prev2 = hash01(x - 2, seed);
      const inTuft = u < 0.36 || (prev < 0.36 && u < 0.7) || (prev2 < 0.36 && prev < 0.7 && u < 0.52);
      if (!inTuft) return DIRT[(x + (x >> 2)) & 1];
      const g = hash01(x, seed + 17);
      if (g < 0.2) return ROOT;
      if (g < 0.46) return DAY[0].base;
      if (g < 0.68) return DAY[1].mid;
      if (g < 0.86) return DAY[2].mid;
      return DAY[0].tip;
    };
    for (let x = 0; x < W; x++) {
      put(x, H - 1, hash01(x, seed + 3) < 0.08 ? ROOT : DIRT[(x & 7) === 3 ? 1 : 0]);
      put(x, H - 2, surface(x));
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

  function frame() {
    raf = 0;
    if (destroyed) return;
    if (typeof document !== 'undefined' && document.hidden) return; // resumes on visibilitychange
    const idle = performance.now() - lastPointerAt > 1500 && !parts.length;
    skip = idle ? !skip : false; // wind-only scenes render at ~30 fps
    if (!skip) {
      step(1);
      draw();
    }
    if (needsFrames()) raf = requestAnimationFrame(frame);
  }
  function needsFrames() {
    if (o.still) return parts.length > 0;
    if (!reduced && o.wind && windSpeed !== 'off') return true;
    if (parts.length) return true;
    // reduced motion: keep going only while springs settle
    return blades.some((b) => b.lean !== 0 || b.flat !== 0) || ptr !== null;
  }
  function start() {
    if (!raf && !destroyed) raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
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

  function spawn(n: number, x: number, y: number, c: RGBA, spread: number, vy: number, g: number, life = 24) {
    for (let i = 0; i < n; i++)
      parts.push({
        x: x + (Math.random() - 0.5) * spread,
        y,
        vx: (Math.random() - 0.5) * 0.8,
        vy: vy + Math.random() * -0.6,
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
    for (let i = a; i <= b; i++) {
      const next = Math.min(columns[i], value);
      if (next < columns[i]) dirty[i] = 1;
      columns[i] = next;
    }
    // Paint in this pointer turn — don't wait for the storage round-trip or the next rAF.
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
      // Echo caught up (or another tab cut even shorter) — this column is acknowledged.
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
    getColumns() {
      return columns.slice();
    },
    setPlots(p) {
      o.plots = p;
      start();
      if (o.still) draw();
    },
    setMode(m) {
      o.mode = m;
      start();
    },
    setPointer,
    setReducedMotion(r) {
      reduced = r;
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
      const cut = heightFromWorldY(y, H, DIRT_H);
      const tallest = colH(x);
      setLocalColumnsCss(fromCss, toCss, cut);
      if (tallest > cut + 0.01) {
        const cutY = H - DIRT_H - cut * (H - DIRT_H);
        spawn(3, x, cutY, DAY[1].tip, r * 2, -1.3, 0.12, 22);
      }
      o.onMow?.(fromCss, toCss, cut);
    },
    pullAt(cssX) {
      const x = cssX / PIXEL;
      const r = 6;
      scars.push({ x: Math.round(x), r });
      const fromCss = cssX - r * PIXEL;
      const toCss = cssX + r * PIXEL;
      setLocalColumnsCss(fromCss, toCss, 0);
      spawn(10, x, H - 4, DAY[2].tip, r, -2.2, 0.16, 26);
      spawn(5, x, H - 3, DIRT[1], r, -1.6, 0.16, 22);
      o.onPull?.(cssX, r * PIXEL);
    },
    waterAt(cssX, cssY) {
      const x = cssX / PIXEL;
      const y = cssY / PIXEL;
      for (let i = 0; i < 3; i++)
        parts.push({
          x: x + 3 + Math.random() * 3,
          y: y + 1,
          vx: 0.15,
          vy: 0.3,
          g: 0.12,
          c: WATER,
          life: 40,
        });
      start();
      const p = api.nearestPlot(cssX, false);
      const id = p && p.kind && p.status !== 'lost' && p.status !== 'empty' ? p.id : null;
      o.onWater?.(id);
      return id;
    },
    plantAt(cssX) {
      const p = api.nearestPlot(cssX, true);
      if (!p) return null;
      spawn(4, p.x, H - 3, DIRT[1], 3, -1.2, 0.14, 16);
      o.onPlant?.(p.id);
      return p.id;
    },
    nearestPlot(cssX, free) {
      const x = cssX / PIXEL;
      let best: OverlayPlot | null = null;
      let bd = Infinity;
      for (const p of o.plots) {
        const isFree = p.status === 'empty' || p.status === 'lost';
        if (free !== isFree) continue;
        const d = Math.abs(p.x - x);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      return best && bd <= 9 ? best : null;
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
