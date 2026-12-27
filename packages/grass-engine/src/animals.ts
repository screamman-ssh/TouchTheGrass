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
  interaction?: AnimalInteraction;
  interactionWait?: number;
  calmWait?: number;
}

export interface AnimalPlant {
  x: number;
  bend: number;
  velocity: number;
  eaten: number;
  regrowAt: number;
}

export interface AnimalInteraction {
  kind: 'nibble' | 'peck' | 'visit' | 'flee' | 'hide';
  targetX: number;
  plant?: AnimalPlant;
  approaching: boolean;
  elapsed: number;
}

export interface AnimalMeadow {
  blades: readonly AnimalPlant[];
  flowers: readonly AnimalPlant[];
  grassHeight(plant: AnimalPlant): number;
  flowerVisible(plant: AnimalPlant): boolean;
  onPeck(a: AnimalActor): void;
  onNibble(plant: AnimalPlant): void;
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
  meadow?: AnimalMeadow,
): { justHatched: boolean } {
  const [lo, hi] = bounds(worldW);
  a.x = clamp(a.x, lo, hi);
  a.age++;

  if (now < a.hatchedAt) {
    a.interaction = undefined;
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
    a.interaction = undefined;
    a.phase = 'idle';
    a.hopY = 0;
    return { justHatched: false };
  }

  if (a.calmWait) a.calmWait--;
  if (meadow && !a.interaction) {
    if (a.interactionWait === undefined) a.interactionWait = 120 + Math.floor(rand() * 240);
    else if (a.interactionWait > 0) a.interactionWait--;
    if (a.interactionWait <= 0 && (a.phase === 'idle' || a.phase === 'blink')) {
      if (startInteraction(a, worldW, meadow)) {
        a.interactionWait = 300 + Math.floor(rand() * 300);
      } else {
        a.interactionWait = 90;
      }
    }
  }
  if (a.interaction) {
    stepInteraction(a, worldW, meadow, rand);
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
  const it = a.interaction;
  if (it && !it.approaching) {
    const t = it.elapsed;
    if (it.kind === 'hide') return 'action';
    if (it.kind === 'flee') return 'idle';
    if (it.kind === 'peck') return t % 30 >= 12 && t % 30 < 22 ? 'peck' : 'idle';
    if (it.kind === 'nibble') {
      if (Math.floor(t / 12) % 2 === 1) return 'idle';
      return a.kind === 'turtle' ? 'nibble' : 'action';
    }
    if (it.kind === 'visit') {
      if (a.kind === 'hedgehog') return 'blink';
      if (Math.floor(t / 18) % 3 === 1) return a.kind === 'snail' ? 'move' : 'blink';
      return 'idle';
    }
  }
  if (a.phase === 'move' && !IS_HOPPER.has(a.kind)) {
    return ((tick >> 3) & 1) === 0 ? 'move' : 'idle';
  }
  return a.phase;
}

function restActor(a: AnimalActor, rand: () => number = Math.random) {
  a.interaction = undefined;
  a.phase = 'idle';
  a.hopY = 0;
  a.wobbleX = 0;
  a.phaseTotal = 40 + Math.floor(rand() * 60);
  a.timer = a.phaseTotal;
}

// Start an occasional species-specific interaction with a nearby plant or the ground.
export function startInteraction(a: AnimalActor, worldW: number, meadow: AnimalMeadow): boolean {
  if (!a.hatched || a.phase === 'egg') return false;
  if (a.kind === 'chicken' || a.kind === 'duckling') {
    a.interaction = { kind: 'peck', targetX: a.x, approaching: false, elapsed: 0 };
    a.phase = 'idle';
    a.hopY = 0;
    return true;
  }

  const nibbling = a.kind === 'rabbit' || a.kind === 'turtle';
  const plants = nibbling ? meadow.blades : meadow.flowers;
  const gap = nibbling ? 6 : 8;
  const range = a.kind === 'snail' || a.kind === 'turtle' ? 20 : 28;
  const [lo, hi] = bounds(worldW);
  let best: AnimalInteraction | undefined;
  let bestDistance = Infinity;

  for (const plant of plants) {
    if (Math.abs(plant.x - a.x) > range + gap) continue;
    if (nibbling ? meadow.grassHeight(plant) < 5 || plant.eaten > 0 : !meadow.flowerVisible(plant)) continue;
    for (const dir of [1, -1] as const) {
      const targetX = plant.x - dir * gap;
      if (targetX < lo || targetX > hi) continue;
      const distance = Math.abs(targetX - a.x);
      if (distance <= range && distance < bestDistance) {
        bestDistance = distance;
        best = {
          kind: nibbling ? 'nibble' : 'visit',
          targetX,
          plant,
          approaching: true,
          elapsed: 0,
        };
      }
    }
  }
  if (!best) return false;
  a.interaction = best;
  a.phase = 'move';
  a.hopY = 0;
  return true;
}

function stepInteraction(
  a: AnimalActor,
  worldW: number,
  meadow: AnimalMeadow | undefined,
  rand: () => number,
) {
  const it = a.interaction!;
  const [lo, hi] = bounds(worldW);
  a.hopY = 0;

  if (it.kind === 'nibble' || it.kind === 'visit') {
    const plant = it.plant;
    if (
      !meadow ||
      !plant ||
      (it.kind === 'nibble' ? meadow.grassHeight(plant) < 3 : !meadow.flowerVisible(plant)) ||
      it.targetX < lo ||
      it.targetX > hi
    ) {
      restActor(a, rand);
      return;
    }
  }

  if (it.approaching) {
    const target = clamp(it.targetX, lo, hi);
    const dx = target - a.x;
    if (dx !== 0) a.dir = dx > 0 ? 1 : -1;
    const speed = it.kind === 'flee' ? Math.max(0.2, SPEED[a.kind] * 1.5) : Math.max(0.08, SPEED[a.kind]);
    if (Math.abs(dx) <= speed) a.x = target;
    else a.x += a.dir * speed;
    it.elapsed++;
    a.phase = 'move';
    if (IS_HOPPER.has(a.kind)) a.hopY = Math.round(Math.abs(Math.sin((it.elapsed / 18) * Math.PI)) * 2);
    if (a.x === target) {
      it.approaching = false;
      it.elapsed = 0;
      a.phase = 'idle';
      a.hopY = 0;
      if (it.plant) a.dir = it.plant.x >= a.x ? 1 : -1;
    }
    return;
  }

  it.elapsed++;
  const t = it.elapsed;
  if (it.kind === 'peck' && t % 30 === 12) meadow?.onPeck(a);
  if (it.kind === 'nibble' && it.plant && (t === 20 || t === 45 || t === 70)) {
    const plant = it.plant;
    const h = meadow!.grassHeight(plant);
    const limit = Math.min(h >= 10 ? 3 : 2, Math.max(0, h - 3));
    if (plant.eaten < limit) {
      plant.eaten++;
      plant.regrowAt = 120;
      meadow!.onNibble(plant);
    }
  }

  const duration =
    it.kind === 'visit' && a.kind === 'hedgehog'
      ? 150
      : { nibble: 90, peck: 90, visit: 120, hide: 100, flee: 40 }[it.kind];
  if (t >= duration) {
    if (it.kind === 'hide' || it.kind === 'flee') a.calmWait = 60;
    restActor(a, rand);
  }
}

// React only to nearby cutting or pulling, without extending repeated reactions.
export function startleActor(
  a: AnimalActor,
  from: number,
  to: number,
  source: number,
  worldW: number,
  reduced: boolean,
) {
  if (reduced || !a.hatched || a.phase === 'egg') return;
  const nearest = clamp(a.x, Math.min(from, to), Math.max(from, to));
  if (Math.abs(a.x - nearest) > 18) return;
  if (a.calmWait || a.interaction?.kind === 'flee' || a.interaction?.kind === 'hide') return;

  a.hopY = 0;
  a.wobbleX = 0;
  a.interactionWait = Math.max(a.interactionWait ?? 0, 300);
  if (a.kind === 'turtle' || a.kind === 'snail' || a.kind === 'hedgehog') {
    a.interaction = { kind: 'hide', targetX: a.x, approaching: false, elapsed: 0 };
    a.phase = 'action';
    return;
  }

  const [lo, hi] = bounds(worldW);
  const origin = nearest === a.x ? source : nearest;
  let dir: 1 | -1 = a.x === origin ? a.dir : a.x > origin ? 1 : -1;
  let targetX = clamp(a.x + dir * 7, lo, hi);
  if (Math.abs(targetX - a.x) < 3) {
    dir = dir === 1 ? -1 : 1;
    targetX = clamp(a.x + dir * 7, lo, hi);
  }
  a.dir = dir;
  a.interaction = { kind: 'flee', targetX, approaching: true, elapsed: 0 };
  a.phase = 'move';
}

// Push nearby grass away from moving animals and let it spring back afterward.
export function stepPlantSpring(plant: AnimalPlant, actors: readonly AnimalActor[], reduced: boolean) {
  if (reduced) {
    plant.bend = 0;
    plant.velocity = 0;
    plant.eaten = 0;
    plant.regrowAt = 0;
    return;
  }

  if (plant.eaten > 0) {
    plant.regrowAt--;
    if (plant.regrowAt <= 0) {
      plant.eaten--;
      plant.regrowAt = plant.eaten > 0 ? 30 : 0;
    }
  }

  if (actors.length === 0 && plant.bend === 0 && plant.velocity === 0) return;

  let target = 0;
  for (const a of actors) {
    if (!a.hatched || a.phase === 'egg') continue;
    const it = a.interaction;
    if (it?.plant === plant && !it.approaching && it.kind !== 'flee' && it.kind !== 'hide') {
      if (it.kind === 'nibble' || (it.kind === 'visit' && a.kind !== 'hedgehog')) {
        target = a.x < plant.x ? -2 : 2;
        break;
      }
    }
    if (a.phase !== 'move') continue;
    const dx = plant.x - a.x;
    const d = Math.abs(dx);
    if (d < 9) target += clamp(dx / 1.5, -1, 1) * 4 * (1 - d / 9);
  }
  target = clamp(target, -4, 4);
  if (target === 0 && plant.bend === 0 && plant.velocity === 0) return;

  plant.velocity = (plant.velocity + (target - plant.bend) * 0.2) * 0.7;
  plant.bend += plant.velocity;
  if (Math.abs(target - plant.bend) < 0.01 && Math.abs(plant.velocity) < 0.01) {
    plant.bend = target;
    plant.velocity = 0;
  }
}
