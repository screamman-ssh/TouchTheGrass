import { ANIMAL_KINDS, type AnimalKind, type MeadowAnimal } from '@ttg/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANIMAL_INTERACTION_SPRITES, ANIMAL_PALETTE } from './animal-sprites';
import {
  actorFrame,
  startInteraction,
  startleActor,
  stepActor,
  stepPlantSpring,
  syncActors,
  type AnimalActor,
  type AnimalMeadow,
  type AnimalPlant,
} from './animals';
import { createGrass, type GrassEngine } from './engine';
import { layoutBlades, layoutWildflowers } from './layout';

const W = 160;

function actor(kind: AnimalKind, x = 60, hatched = true): AnimalActor {
  const now = Date.now();
  return syncActors(
    [],
    [{ id: kind, kind, x: x * 5, placedAt: now, hatchedAt: hatched ? now - 1000 : now + 60_000 }],
    W,
    now,
  )[0];
}

function plant(x: number): AnimalPlant {
  return { x, bend: 0, velocity: 0, eaten: 0, regrowAt: 0 };
}

function meadow(blades: AnimalPlant[] = [], flowers: AnimalPlant[] = []) {
  const m = {
    blades,
    flowers,
    grassHeight: vi.fn(() => 12),
    flowerVisible: vi.fn(() => true),
    onPeck: vi.fn(),
    onNibble: vi.fn(),
  } satisfies AnimalMeadow;
  return m;
}

function advance(a: AnimalActor, m: AnimalMeadow, ticks: number, each?: () => void) {
  for (let i = 0; i < ticks; i++) {
    stepActor(a, W, Date.now(), false, () => 0.5, m);
    for (const p of [...m.blades, ...m.flowers]) stepPlantSpring(p, [a], false);
    each?.();
  }
}

describe('animal interactions with the meadow', () => {
  it.each(ANIMAL_KINDS)('bends grass away from a passing %s and springs back', (kind) => {
    const a = actor(kind);
    const left = plant(56);
    const right = plant(64);
    const far = plant(90);
    a.phase = 'move';
    for (let i = 0; i < 30; i++) {
      for (const p of [left, right, far]) stepPlantSpring(p, [a], false);
    }
    expect(left.bend).toBeLessThan(-1);
    expect(right.bend).toBeGreaterThan(1);
    expect(far.bend).toBe(0);

    a.phase = 'idle';
    for (let i = 0; i < 150; i++) {
      for (const p of [left, right]) stepPlantSpring(p, [a], false);
    }
    expect([left.bend, right.bend, left.velocity, right.velocity]).toEqual([0, 0, 0, 0]);
  });

  it('does not bend grass around eggs', () => {
    const a = actor('rabbit', 60, false);
    a.phase = 'move';
    const p = plant(63);
    stepPlantSpring(p, [a], false);
    expect(p.bend).toBe(0);
  });

  it.each(['rabbit', 'turtle'] as const)('lets the %s nibble a few grass tips that grow back', (kind) => {
    const a = actor(kind);
    const grass = plant(70);
    const flower = plant(62);
    const m = meadow([grass], [flower]);
    const layer = a.behindGrass;
    expect(startInteraction(a, W, m)).toBe(true);
    let most = 0;
    const frames = new Set<string>();
    for (let i = 0; i < 600 && a.interaction; i++) {
      advance(a, m, 1, () => {
        most = Math.max(most, grass.eaten);
        frames.add(actorFrame(a, 0));
      });
    }
    expect(a.interaction).toBeUndefined();
    for (let i = 0; i < 240; i++) {
      stepPlantSpring(grass, [], false);
      stepPlantSpring(flower, [], false);
    }
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(3);
    expect(m.onNibble).toHaveBeenCalled();
    expect(frames.has(kind === 'turtle' ? 'nibble' : 'action')).toBe(true);
    expect(grass.eaten).toBe(0);
    expect(flower.eaten).toBe(0);
    expect(a.behindGrass).toBe(layer);
    expect(startInteraction(actor(kind), W, meadow([], [flower]))).toBe(false);
  });

  it.each(['chicken', 'duckling'] as const)('pauses the %s to peck the ground', (kind) => {
    const a = actor(kind);
    const m = meadow();
    expect(startInteraction(a, W, m)).toBe(true);
    const x = a.x;
    let pecked = false;
    advance(a, m, 90, () => {
      expect(a.x).toBe(x);
      if (actorFrame(a, 0) === 'peck') pecked = true;
    });
    expect(pecked).toBe(true);
    expect(m.onPeck).toHaveBeenCalledTimes(3);
    expect(a.interaction).toBeUndefined();
    expect(a.phase).toBe('idle');
  });

  it.each(['frog', 'snail', 'hedgehog'] as const)('lets the %s visit a nearby flower', (kind) => {
    const a = actor(kind);
    const flower = plant(76);
    const m = meadow([plant(62)], [flower]);
    expect(startInteraction(a, W, m)).toBe(true);
    let visited = false;
    advance(a, m, 400, () => {
      if (a.interaction?.kind === 'visit' && !a.interaction.approaching) {
        visited = true;
        expect(a.x).toBe(68);
        expect(a.dir).toBe(1);
        if (kind === 'hedgehog') expect(actorFrame(a, 0)).toBe('blink');
      }
    });
    expect(visited).toBe(true);
    expect(flower.eaten).toBe(0);
    expect(m.onNibble).not.toHaveBeenCalled();
  });

  it('starts interactions occasionally on its own', () => {
    const a = actor('chicken');
    const m = meadow();
    let starts = 0;
    let active = false;
    advance(a, m, 1500, () => {
      const now = a.interaction?.kind === 'peck';
      if (now && !active) starts++;
      active = now;
    });
    expect(starts).toBeGreaterThanOrEqual(2);
    expect(starts).toBeLessThanOrEqual(5);
  });

  it('stops visiting a flower that has been removed', () => {
    const a = actor('frog');
    const m = meadow([], [plant(70)]);
    startInteraction(a, W, m);
    m.flowerVisible.mockReturnValue(false);
    advance(a, m, 1);
    expect(a.interaction).toBeUndefined();
    expect(a.phase).toBe('idle');
  });

  it.each(ANIMAL_KINDS)('makes the %s react to a nearby disturbance and then recover', (kind) => {
    const a = actor(kind);
    const m = meadow();
    const layer = a.behindGrass;
    startleActor(a, 64, 72, 68, W, false);
    const hides = kind === 'turtle' || kind === 'snail' || kind === 'hedgehog';
    expect(a.interaction?.kind).toBe(hides ? 'hide' : 'flee');
    if (hides) expect(actorFrame(a, 0)).toBe('action');

    advance(a, m, 20);
    startleActor(a, 64, 72, 68, W, false);
    for (let i = 0; i < 160 && a.interaction; i++) {
      advance(a, m, 1);
      if (hides) expect(a.x).toBe(60);
    }
    expect(a.x).toBe(hides ? 60 : 53);
    expect(a.interaction).toBeUndefined();
    expect(a.phase).toBe('idle');
    expect(a.behindGrass).toBe(layer);
  });

  it('ignores distant disturbances and eggs, and keeps fleeing animals inside the viewport', () => {
    const far = actor('frog', 120);
    const egg = actor('rabbit', 60, false);
    startleActor(far, 56, 64, 60, W, false);
    startleActor(egg, 56, 64, 60, W, false);
    expect(far.interaction).toBeUndefined();
    expect(egg.interaction).toBeUndefined();

    const edge = actor('frog', 5);
    startleActor(edge, 6, 14, 10, W, false);
    advance(edge, meadow(), 100);
    expect(edge.x).toBeGreaterThanOrEqual(5);
    expect(edge.x).toBeLessThanOrEqual(W - 5);
  });

  it('clears interactions and keeps animals and plants still with reduced motion', () => {
    const a = actor('rabbit');
    const grass = plant(68);
    const m = meadow([grass]);
    startInteraction(a, W, m);
    advance(a, m, 60);
    const x = a.x;
    stepActor(a, W, Date.now(), true, () => 0.5, m);
    stepPlantSpring(grass, [a], true);
    startleActor(a, 56, 64, 60, W, true);
    for (let i = 0; i < 1000; i++) stepActor(a, W, Date.now(), true, () => 0.5, m);
    expect(a.x).toBe(x);
    expect(a.interaction).toBeUndefined();
    expect(a.phase).toBe('idle');
    expect(grass.bend).toBe(0);
    expect(grass.eaten).toBe(0);
  });

  it('uses tiny, valid pixel grids for the additional poses', () => {
    for (const poses of Object.values(ANIMAL_INTERACTION_SPRITES)) {
      for (const grid of Object.values(poses)) {
        expect(Math.max(grid.length, ...grid.map((row) => row.length))).toBeLessThanOrEqual(10);
        for (const row of grid) {
          expect(row.length).toBe(grid[0].length);
          for (const ch of row) if (ch !== '.') expect(ANIMAL_PALETTE[ch]).toBeDefined();
        }
      }
    }
  });
});

describe('animal interactions in the engine', () => {
  let engine: GrassEngine | undefined;
  let data: Uint8ClampedArray;
  const height = 36;

  beforeEach(() => {
    vi.stubGlobal('addEventListener', () => {});
    vi.stubGlobal('removeEventListener', () => {});
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    vi.stubGlobal('document', {
      hidden: false,
      addEventListener: () => {},
      removeEventListener: () => {},
      documentElement: { addEventListener: () => {}, removeEventListener: () => {} },
    });
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
  });

  afterEach(() => {
    engine?.destroy();
    engine = undefined;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function setup(kind: AnimalKind | null, x = 60, reducedMotion = false) {
    const ctx = {
      imageSmoothingEnabled: false,
      createImageData: (w: number, h: number) => {
        data = new Uint8ClampedArray(w * h * 4);
        return { data, width: w, height: h };
      },
      putImageData: () => {},
    };
    const canvas = {
      style: {},
      width: 0,
      height: 0,
      getBoundingClientRect: () => ({ width: W * 5, height: height * 5, left: 0, top: 0 }),
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement;
    const now = Date.now();
    const animals: MeadowAnimal[] = kind
      ? [{ id: kind, kind, x: x * 5, placedAt: now - 2000, hatchedAt: now - 1000 }]
      : [];
    const onMow = vi.fn();
    const onPull = vi.fn();
    engine = createGrass(canvas, {
      coverage: 0.8,
      seed: 11,
      bees: 0,
      wind: false,
      pointer: null,
      reducedMotion,
      animals,
      onMow,
      onPull,
    });
    return { engine, onMow, onPull };
  }

  function locate(kind: AnimalKind): number | null {
    for (let x = 0; x < W; x++) {
      if (engine!.animalAt(x * 5 + 1, (height - 3) * 5 + 1) === kind) return x;
    }
    return null;
  }

  function ticks(n: number) {
    for (let i = 0; i < n; i++) engine!.redraw();
  }

  it.each(['cut', 'pull'] as const)('reacts when the user uses %s on nearby grass', (tool) => {
    const { engine: e } = setup('frog', 60);
    const before = locate('frog')!;
    if (tool === 'cut') e.mowAt(68 * 5, (height - 3) * 5);
    else e.pullAt(68 * 5);
    ticks(35);
    expect(locate('frog')!).toBeLessThan(before);
  });

  it('does not react to cutting above the grass', () => {
    const { engine: e } = setup('turtle', 60);
    const before = data.slice();
    e.mowAt(68 * 5, 0);
    expect(data).toEqual(before);
    expect(e.getColumns().every((c) => c === 0.8)).toBe(true);
  });

  it.each(['turtle', 'snail', 'hedgehog'] as const)('allows the hand to pick up a hiding %s', (kind) => {
    const { engine: e, onPull } = setup(kind, 60);
    e.pullAt(68 * 5);
    ticks(5);
    const columns = e.getColumns();
    expect(e.pickupAnimalAt(60 * 5, (height - 3) * 5)).toBe(kind);
    expect(e.getColumns()).toEqual(columns);
    expect(onPull).toHaveBeenCalledTimes(1);
  });

  it.each(['rabbit', 'turtle'] as const)('keeps saved grass unchanged while the %s nibbles', (kind) => {
    const blade = layoutBlades(W, 11).find((b) => b.x > 60 && b.kind === 'meadow')!;
    const { engine: e, onMow, onPull } = setup(kind, blade.x - 6);
    const before = e.getColumns();
    ticks(700);
    expect(e.getColumns()).toEqual(before);
    expect(onMow).not.toHaveBeenCalled();
    expect(onPull).not.toHaveBeenCalled();
  });

  it('renders temporary nibbling without changing the saved meadow', () => {
    const blade = layoutBlades(W, 11).find((b) => b.x > 60 && b.kind === 'meadow')!;
    setup('rabbit', blade.x - 6);
    ticks(300);
    engine!.setAnimals([]);
    engine!.redraw();
    const afterNibbling = data.slice();
    expect(engine!.getColumns().every((c) => c === 0.8)).toBe(true);
    ticks(300);
    const regrown = data.slice();

    engine!.destroy();
    setup(null);
    expect(regrown).toEqual(data);
    expect(afterNibbling).not.toEqual(regrown);
  });

  it('moves a snail toward a flower in the rendered meadow', () => {
    const flower = layoutWildflowers(W, 11, 30)[0];
    const { engine: e } = setup('snail', flower.x - 14);
    const before = locate('snail')!;
    ticks(450);
    expect(locate('snail')).not.toBe(before);
    expect(e.getColumns().every((c) => c === 0.8)).toBe(true);
  });

  it('stays still when reduced motion is enabled during an interaction', () => {
    const { engine: e } = setup('chicken', 60);
    ticks(245);
    e.setReducedMotion(true);
    const before = locate('chicken');
    e.pullAt(68 * 5);
    ticks(100);
    expect(locate('chicken')).toBe(before);
  });
});
