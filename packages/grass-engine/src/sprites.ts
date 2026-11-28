import { FLOWER_COLORS, FLOWER_KINDS, type FlowerKind } from '@ttg/core';
import { TOOL_META, TOOL_PALETTE, TOOL_SPRITES, UI_PALETTE, UI_SPRITES } from './sprite-data';

export { TOOL_META, TOOL_SPRITES, UI_SPRITES };
export type ToolSprite = keyof typeof TOOL_SPRITES;

function kindColors(kind: FlowerKind | null | undefined) {
  if (!kind) return null;
  const c = FLOWER_COLORS[kind];
  return { P: c.petal, C: c.center };
}

function pad(grid: string[]): string[] {
  const w = Math.max(...grid.map((r) => r.length));
  return grid.map((r) => r.padEnd(w, '.'));
}

/** Draw a char grid to a new canvas (each char = `scale` CSS px). */
export function gridCanvas(
  grid: string[],
  palette: Record<string, string>,
  scale: number,
): HTMLCanvasElement {
  const g = pad(grid);
  const w = g[0].length;
  const h = g.length;
  const cv = document.createElement('canvas');
  cv.width = w * scale;
  cv.height = h * scale;
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const col = palette[g[y][x]];
      if (!col) continue;
      c.fillStyle = col;
      c.fillRect(x * scale, y * scale, scale, scale);
    }
  cv.style.imageRendering = 'pixelated';
  cv.style.width = `${w * scale}px`;
  cv.style.height = `${h * scale}px`;
  cv.setAttribute('aria-hidden', 'true');
  return cv;
}

/** A tool / FX sprite frame (scissors, hand, can, toolbox, seed, seedDrop, clip, drop, …). */
export function toolSprite(
  name: string,
  frame = 0,
  opts: { scale?: number; kind?: FlowerKind | null } = {},
): HTMLCanvasElement {
  const frames = TOOL_SPRITES[name];
  if (!frames) throw new Error(`no sprite ${name}`);
  const pal = { ...TOOL_PALETTE, ...(kindColors(opts.kind) ?? {}) };
  return gridCanvas(frames[Math.min(frame, frames.length - 1)], pal, opts.scale ?? 5);
}

/** A UI icon or garden plant sprite (tuft, gear, clock, plant-bloom, …). */
export function uiSprite(
  name: string,
  opts: { scale?: number; kind?: FlowerKind | null } = {},
): HTMLCanvasElement {
  const grid = UI_SPRITES[name];
  if (!grid) throw new Error(`no sprite ${name}`);
  const pal = { ...UI_PALETTE, ...(kindColors(opts.kind) ?? {}) };
  return gridCanvas(grid, pal, opts.scale ?? 3);
}

export function spriteDataURL(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png');
}

/** Parse '#rrggbb' to RGBA bytes. */
export function hexRgba(h: string): [number, number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

/** Plant grids in RGBA for blitting into the engine's world buffer, keyed by `${stage}:${kind}`. */
const plantCache = new Map<
  string,
  { w: number; h: number; px: ([number, number, number, number] | null)[] }
>();
export function plantPixels(stage: 'seed' | 'sprout' | 'bloom' | 'wilt', kind: FlowerKind) {
  const key = `${stage}:${kind}`;
  let hit = plantCache.get(key);
  if (hit) return hit;
  const g = pad(UI_SPRITES[`plant-${stage}`]);
  const pal: Record<string, string> = { ...UI_PALETTE, ...(kindColors(kind) ?? {}) };
  const px = g.flatMap((row) => [...row].map((ch) => (pal[ch] ? hexRgba(pal[ch]) : null)));
  hit = { w: g[0].length, h: g.length, px };
  plantCache.set(key, hit);
  return hit;
}

export const KIND_INDEX = (k: FlowerKind) => FLOWER_KINDS.indexOf(k);
