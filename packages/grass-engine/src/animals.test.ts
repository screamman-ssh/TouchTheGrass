import { ANIMAL_KINDS, EGG_HATCH_MS, normalize, type MeadowAnimal } from '@ttg/core';
import { describe, expect, it } from 'vitest';
import { actorFrame, stepActor, syncActors } from './animals';
import { ANIMAL_SPRITES } from './animal-sprites';

const T0 = 1_700_000_000_000;

describe('meadow animal actors', () => {
  it('wobbles as an egg before hatchedAt, then hatches once', () => {
    const list: MeadowAnimal[] = [
      { id: 'frog-1', kind: 'frog', x: 250, placedAt: T0, hatchedAt: T0 + EGG_HATCH_MS },
    ];
    const [a] = syncActors([], list, 120, T0);
    expect(a.phase).toBe('egg');
    expect(a.hatched).toBe(false);

    const before = stepActor(a, 120, T0 + 500, false, () => 0.5);
    expect(before.justHatched).toBe(false);
    expect(a.phase).toBe('egg');
    expect(actorFrame(a, 0)).toBe('egg');

    const hatch = stepActor(a, 120, T0 + EGG_HATCH_MS, false, () => 0.5);
    expect(hatch.justHatched).toBe(true);
    expect(a.hatched).toBe(true);
    expect(a.phase).toBe('idle');

    const after = stepActor(a, 120, T0 + EGG_HATCH_MS + 100, false, () => 0.5);
    expect(after.justHatched).toBe(false);
  });

  it('keeps wandering animals strictly within viewport bounds', () => {
    const list: MeadowAnimal[] = ANIMAL_KINDS.map((kind, i) => ({
      id: `${kind}-${i}`,
      kind,
      x: i * 150,
      placedAt: T0 - 10_000,
      hatchedAt: T0 - 5_000,
    }));
    const actors = syncActors([], list, 80, T0);
    for (let t = 0; t < 400; t++) {
      for (const a of actors) {
        stepActor(a, 80, T0 + t * 33, false, () => ((t * 37) % 100) / 100);
        expect(a.x).toBeGreaterThanOrEqual(5);
        expect(a.x).toBeLessThanOrEqual(75);
      }
    }
  });

  it('keeps eggs and animals still under reduced motion', () => {
    const list: MeadowAnimal[] = [
      { id: 'rabbit-1', kind: 'rabbit', x: 150, placedAt: T0, hatchedAt: T0 + EGG_HATCH_MS },
    ];
    const [a] = syncActors([], list, 120, T0);
    stepActor(a, 120, T0 + 100, true);
    expect(a.wobbleX).toBe(0);
    stepActor(a, 120, T0 + EGG_HATCH_MS, true);
    const x0 = a.x;
    for (let i = 0; i < 60; i++) stepActor(a, 120, T0 + EGG_HATCH_MS + i * 50, true);
    expect(a.x).toBe(x0);
    expect(a.phase).toBe('idle');
    expect(a.hopY).toBe(0);
  });
  it('keeps every sprite frame inside the viewport at both edges', () => {
    const list: MeadowAnimal[] = ANIMAL_KINDS.flatMap((kind) =>
      [0, 400].map((x) => ({
        id: kind + '-' + x,
        kind,
        x,
        placedAt: T0 - 10_000,
        hatchedAt: T0 - 5_000,
      })),
    );
    const actors = syncActors([], list, 80, T0);
    for (const a of actors) {
      for (const [frame, grid] of Object.entries(ANIMAL_SPRITES[a.kind])) {
        const w = Math.max(...grid.map((row) => row.length));
        for (const wobble of frame === 'egg' ? [-1, 0, 1] : [0]) {
          const left = Math.round(a.x) + wobble - (w >> 1);
          expect(left).toBeGreaterThanOrEqual(0);
          expect(left + w).toBeLessThanOrEqual(80);
        }
      }
    }
  });

  it('limits hopping to two art pixels', () => {
    const [a] = syncActors(
      [],
      [{ id: 'frog', kind: 'frog', x: 200, placedAt: T0 - 10_000, hatchedAt: T0 - 5_000 }],
      80,
      T0,
    );
    let highest = 0;
    for (let t = 0; t < 300; t++) {
      stepActor(a, 80, T0 + t * 33, false, () => 0.5);
      highest = Math.max(highest, a.hopY);
    }
    expect(highest).toBe(2);
  });
});

describe('animal layers', () => {
  it('assigns both layers and keeps each layer through hatching, movement, and reloads', () => {
    const list: MeadowAnimal[] = Array.from({ length: 24 }, (_, i) => ({
      id: 'rabbit-' + (T0 + i * 1000) + '-' + i,
      kind: 'rabbit',
      x: 50 + i * 20,
      placedAt: T0,
      hatchedAt: T0 + EGG_HATCH_MS,
    }));
    const actors = syncActors([], list, 160, T0);
    const layers = actors.map((a) => a.behindGrass);
    expect(new Set(layers)).toEqual(new Set([true, false]));

    for (let t = 0; t < 300; t++) {
      for (const a of actors) stepActor(a, 160, T0 + t * 33, false, () => 0.5);
    }
    expect(actors.every((a) => a.hatched)).toBe(true);
    expect(actors.map((a) => a.behindGrass)).toEqual(layers);

    const synced = syncActors(actors, list.slice().reverse(), 160, T0 + 10_000);
    expect(synced.map((a) => a.behindGrass)).toEqual(layers.slice().reverse());

    const saved = normalize(JSON.parse(JSON.stringify({ meadow: { eggs: {}, animals: list } })), T0 + 10_000);
    const reloaded = syncActors([], saved.meadow.animals, 160, T0 + 10_000);
    expect(reloaded.map((a) => a.behindGrass)).toEqual(layers);
  });
});
