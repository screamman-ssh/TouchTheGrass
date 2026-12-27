import type { AnimalKind } from '@ttg/core';
import {
  ANIMAL_INTERACTION_SPRITES,
  ANIMAL_PALETTE,
  ANIMAL_SPRITES,
  type AnimalFrame,
} from './animal-sprites';
import { TOOL_META, TOOL_PALETTE, TOOL_SPRITES, UI_PALETTE, UI_SPRITES } from './sprite-data';

export { ANIMAL_INTERACTION_SPRITES, ANIMAL_PALETTE, ANIMAL_SPRITES, TOOL_META, TOOL_SPRITES, UI_SPRITES };
export type { AnimalFrame };
export type ToolSprite = keyof typeof TOOL_SPRITES;

function pad(grid: string[]): string[] {
  const w = Math.max(...grid.map((r) => r.length));
  return grid.map((r) => r.padEnd(w, '.'));
}

// Draw a char grid to a new canvas where each char is scale CSS px.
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

// Render a tool or FX sprite frame.
export function toolSprite(name: string, frame = 0, opts: { scale?: number } = {}): HTMLCanvasElement {
  const frames = TOOL_SPRITES[name];
  if (!frames) throw new Error(`no sprite ${name}`);
  return gridCanvas(frames[Math.min(frame, frames.length - 1)], TOOL_PALETTE, opts.scale ?? 5);
}

// Render a UI icon sprite.
export function uiSprite(name: string, opts: { scale?: number } = {}): HTMLCanvasElement {
  const grid = UI_SPRITES[name];
  if (!grid) throw new Error(`no sprite ${name}`);
  return gridCanvas(grid, UI_PALETTE, opts.scale ?? 3);
}

// Resolve a base or interaction sprite, falling back to the idle pose.
function animalGrid(kind: AnimalKind, frame: AnimalFrame): string[] | undefined {
  if (frame === 'peck' || frame === 'nibble') {
    return ANIMAL_INTERACTION_SPRITES[kind]?.[frame] ?? ANIMAL_SPRITES[kind]?.idle;
  }
  return ANIMAL_SPRITES[kind]?.[frame];
}

// Render an animal or egg sprite frame.
export function animalSprite(
  kind: AnimalKind,
  frame: AnimalFrame = 'egg',
  opts: { scale?: number } = {},
): HTMLCanvasElement {
  const grid = animalGrid(kind, frame);
  if (!grid) throw new Error(`no animal sprite ${kind}:${frame}`);
  return gridCanvas(grid, ANIMAL_PALETTE, opts.scale ?? 6);
}

export function spriteDataURL(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png');
}

// Parse '#rrggbb' to RGBA bytes.
export function hexRgba(h: string): [number, number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

const animalCache = new Map<
  string,
  { w: number; h: number; px: ([number, number, number, number] | null)[] }
>();

// Cached RGBA pixels for blitting animals and eggs into the engine world buffer.
export function animalPixels(kind: AnimalKind, frame: AnimalFrame) {
  const key = `${kind}:${frame}`;
  let hit = animalCache.get(key);
  if (hit) return hit;
  const g = pad(animalGrid(kind, frame)!);
  const px = g.flatMap((row) =>
    [...row].map((ch) => (ANIMAL_PALETTE[ch] ? hexRgba(ANIMAL_PALETTE[ch]) : null)),
  );
  hit = { w: g[0].length, h: g.length, px };
  animalCache.set(key, hit);
  return hit;
}
