// Pixel sprites rendered at build time as inline SVG data URIs (no client JS needed for static art).
import type { AnimalKind } from '@ttg/core';
import {
  ANIMAL_PALETTE,
  ANIMAL_SPRITES,
  TOOL_SPRITES,
  UI_SPRITES,
  type AnimalFrame,
} from '@ttg/grass-engine';
import { TOOL_PALETTE, UI_PALETTE } from '@ttg/grass-engine/sprite-data';

export function pixelSvg(grid: string[], palette: Record<string, string>): string {
  const w = Math.max(...grid.map((r) => r.length));
  const rects: string[] = [];
  grid.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const c = palette[ch];
      if (c && ch !== '.') rects.push(`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>`);
    }),
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${grid.length}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const ui = (name: string) => {
  const g = UI_SPRITES[name];
  return {
    src: pixelSvg(g, { P: '#e05040', C: '#ffd24a', ...UI_PALETTE }),
    w: Math.max(...g.map((r) => r.length)),
    h: g.length,
  };
};
export const tool = (name: string, frame = 0) => {
  const g = TOOL_SPRITES[name][frame];
  return { src: pixelSvg(g, TOOL_PALETTE), w: Math.max(...g.map((r) => r.length)), h: g.length };
};
export const animal = (kind: AnimalKind, frame: AnimalFrame = 'egg') => {
  const g = ANIMAL_SPRITES[kind][frame];
  return { src: pixelSvg(g, ANIMAL_PALETTE), w: Math.max(...g.map((r) => r.length)), h: g.length };
};

export default ui('tuft').src;
