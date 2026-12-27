import { hash01, type AnimalKind, type MeadowAnimal } from '@ttg/core';
import type { AnimalFrame } from './animal-sprites';
import { PIXEL } from './physics';

export interface AnimalActor {
  id: string;
  kind: AnimalKind;
  x: number;
  dir: 1 | -1;
  behindGrass: boolean;
  hatchedAt: number;
  hatched: boolean;
  phase: 'egg' | 'idle' | 'blink' | 'move' | 'action';
  timer: number;
  phaseTotal: number;
  hopY: number;
  wobbleX: number;
  age: number;
}

export const ANIMAL_MARGIN = 5;

const SPEED: Record<AnimalKind, number> = {
  frog: 0.2,
  chicken: 0.12,
  duckling: 0.1,
  rabbit: 0.22,
  turtle: 0.05,
  snail: 0.035,
  hedgehog: 0.08,
};

const IS_HOPPER = new Set<AnimalKind>(['frog', 'rabbit']);
const IS_FLAPPER = new Set<AnimalKind>(['chicken', 'duckling']);

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

function bounds(worldW: number): [number, number] {
  const m = Math.min(ANIMAL_MARGIN, Math.max(2, Math.floor(worldW / 4)));
  return [m, Math.max(m, worldW - m)];
}

// Derive a stable pseudo-random layer from the saved animal id.
function isBehindGrass(id: string): boolean {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return hash01(hash, 101) < 0.5;
}

// Keep live actor positions when storage updates and clamp every animal inside the viewport.
export function syncActors(
  prev: AnimalActor[],
  list: MeadowAnimal[],
  worldW: number,
  now: number,
): AnimalActor[] {
  const byId = new Map(prev.map((a) => [a.id, a]));
  const [lo, hi] = bounds(worldW);
  return list.map((m, i) => {
    const old = byId.get(m.id);
    if (old) {
      old.x = clamp(old.x, lo, hi);
      old.hatchedAt = m.hatchedAt;
      return old;
    }
    const hatched = now >= m.hatchedAt;
    return {
      id: m.id,
      kind: m.kind,
      x: clamp(m.x / PIXEL, lo, hi),
      dir: i % 2 === 0 ? 1 : -1,
      behindGrass: isBehindGrass(m.id),
      hatchedAt: m.hatchedAt,
      hatched,
      phase: hatched ? 'idle' : 'egg',
      timer: 20 + ((i * 13) % 40),
      phaseTotal: 40,
      hopY: 0,
      wobbleX: 0,
      age: 0,
    };
  });
}

function pickNextPhase(a: AnimalActor, rand: () => number) {
  const r = rand();
  if (a.phase === 'idle') {
    if (r < 0.25) {
      a.phase = 'blink';
      a.phaseTotal = a.kind === 'snail' ? 20 : 12;
      a.timer = a.phaseTotal;
      return;
    }
    if (IS_HOPPER.has(a.kind)) {
      if (rand() < 0.35) a.dir = a.dir === 1 ? -1 : 1;
      a.phase = 'action';
      a.phaseTotal = 12;
      a.timer = 12;
      return;
    }
    if (r < 0.45) {
      a.phase = 'action';
      a.phaseTotal = IS_FLAPPER.has(a.kind) ? 18 : 80;
      a.timer = a.phaseTotal;
      return;
    }
    if (rand() < 0.35) a.dir = a.dir === 1 ? -1 : 1;
    a.phase = 'move';
    a.phaseTotal = 45 + Math.floor(rand() * 45);
    a.timer = a.phaseTotal;
    return;
  }

  if (a.phase === 'action' && IS_HOPPER.has(a.kind)) {
    a.phase = 'move';
    a.phaseTotal = 18;
    a.timer = 18;
    return;
  }

  a.phase = 'idle';
  a.hopY = 0;
  a.phaseTotal = 40 + Math.floor(rand() * 60);
  a.timer = a.phaseTotal;
}

export function stepActor(
  a: AnimalActor,
  worldW: number,
  now: number,
  reduced: boolean,
  rand: () => number = Math.random,
): { justHatched: boolean } {
  const [lo, hi] = bounds(worldW);
  a.x = clamp(a.x, lo, hi);
  a.age++;

  if (now < a.hatchedAt) {
    a.phase = 'egg';
    a.hopY = 0;
    if (reduced) {
      a.wobbleX = 0;
    } else {
      const cycle = a.age % 24;
      a.wobbleX = cycle < 4 ? -1 : cycle < 8 ? 1 : cycle < 11 ? -1 : 0;
    }
    return { justHatched: false };
  }

  if (!a.hatched) {
    a.hatched = true;
    a.wobbleX = 0;
    a.phase = 'idle';
    a.timer = 24;
    a.phaseTotal = 24;
    return { justHatched: true };
  }

  a.wobbleX = 0;
  if (reduced) {
    a.phase = 'idle';
    a.hopY = 0;
    return { justHatched: false };
  }

  if (a.phase === 'move') {
    a.x += a.dir * SPEED[a.kind];
    if (a.x <= lo) {
      a.x = lo;
      a.dir = 1;
    } else if (a.x >= hi) {
      a.x = hi;
      a.dir = -1;
    }
    if (IS_HOPPER.has(a.kind) && a.phaseTotal > 0) {
      const p = 1 - a.timer / a.phaseTotal;
      a.hopY = Math.round(Math.sin(Math.PI * p) * 2);
    } else {
      a.hopY = 0;
    }
  } else if (a.phase === 'action' && IS_FLAPPER.has(a.kind)) {
    a.hopY = (a.timer >> 2) & 1;
  } else {
    a.hopY = 0;
  }

  a.timer--;
  if (a.timer <= 0) pickNextPhase(a, rand);
  return { justHatched: false };
}

export function actorFrame(a: AnimalActor, tick: number): AnimalFrame {
  if (a.phase === 'move' && !IS_HOPPER.has(a.kind)) {
    return ((tick >> 3) & 1) === 0 ? 'move' : 'idle';
  }
  return a.phase;
}
