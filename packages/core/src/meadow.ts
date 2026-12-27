import { ANIMAL_KINDS, EGG_HATCH_MS, MAX_ANIMALS, MAX_EGGS, type AnimalKind } from './constants';
import type { Meadow, MeadowAnimal } from './types';

export interface LegacyGarden {
  seeds?: Record<string, unknown>;
  plots?: Array<{ species?: unknown; gone?: unknown }>;
}

const ANIMAL_SET = new Set<string>(ANIMAL_KINDS);

export function isAnimalKind(v: unknown): v is AnimalKind {
  return typeof v === 'string' && ANIMAL_SET.has(v);
}

export function emptyEggs(): Record<AnimalKind, number> {
  return Object.fromEntries(ANIMAL_KINDS.map((k) => [k, 0])) as Record<AnimalKind, number>;
}

export function emptyMeadow(): Meadow {
  return { eggs: emptyEggs(), animals: [] };
}

export function totalEggs(m: Meadow): number {
  return Object.values(m.eggs).reduce((s, n) => s + n, 0);
}

export function awardEgg(m: Meadow, kind: AnimalKind): { meadow: Meadow; awarded: number } {
  const space = MAX_EGGS - totalEggs(m);
  if (space <= 0) return { meadow: m, awarded: 0 };
  return {
    meadow: { ...m, eggs: { ...m.eggs, [kind]: (m.eggs[kind] ?? 0) + 1 } },
    awarded: 1,
  };
}

export function placeEgg(m: Meadow, kind: AnimalKind, x: number, now: number): Meadow {
  const have = m.eggs[kind] ?? 0;
  if (have <= 0 || m.animals.length >= MAX_ANIMALS) return m;
  const clampedX = Number.isFinite(x) ? Math.max(0, Math.round(x)) : 0;
  const id = `${kind}-${now}-${m.animals.length}`;
  const animal: MeadowAnimal = {
    id,
    kind,
    x: clampedX,
    placedAt: now,
    hatchedAt: now + EGG_HATCH_MS,
  };
  return {
    eggs: { ...m.eggs, [kind]: have - 1 },
    animals: [...m.animals, animal],
  };
}

// Return an animal from the meadow back into an unplaced egg of the same kind.
export function pickupAnimal(m: Meadow, id: string): Meadow {
  const idx = m.animals.findIndex((a) => a.id === id);
  if (idx < 0) return m;
  const animal = m.animals[idx];
  return {
    eggs: { ...m.eggs, [animal.kind]: (m.eggs[animal.kind] ?? 0) + 1 },
    animals: m.animals.filter((_, i) => i !== idx),
  };
}

// Permanently remove an animal or placed egg from the meadow without returning an egg.
export function removeAnimal(m: Meadow, id: string): Meadow {
  const idx = m.animals.findIndex((a) => a.id === id);
  if (idx < 0) return m;
  return {
    ...m,
    animals: m.animals.filter((_, i) => i !== idx),
  };
}

// Weights favour animal kinds with fewer eggs so players see variety without strict lockouts.
export function eggPickWeights(counts: Record<AnimalKind, number>): number[] {
  return ANIMAL_KINDS.map((k) => 1 / (1 + Math.max(0, counts[k] ?? 0)));
}

export function pickAnimalKind(counts: Record<AnimalKind, number>, roll: number): AnimalKind {
  const weights = eggPickWeights(counts);
  const total = weights.reduce((s, w) => s + w, 0);
  let t = (Number.isFinite(roll) ? Math.min(1, Math.max(0, roll)) : 0) * total;
  if (t >= total) t = total * (1 - Number.EPSILON);
  for (let i = 0; i < ANIMAL_KINDS.length; i++) {
    t -= weights[i];
    if (t < 0) return ANIMAL_KINDS[i];
  }
  return ANIMAL_KINDS[ANIMAL_KINDS.length - 1];
}

// Convert legacy unused seeds and active planted flowers one-to-one into unplaced eggs.
export function migrateLegacyGarden(garden: LegacyGarden | undefined, seed: number): Meadow {
  const eggs = emptyEggs();
  if (!garden || typeof garden !== 'object') return { eggs, animals: [] };

  let total = 0;
  if (garden.seeds && typeof garden.seeds === 'object') {
    for (const v of Object.values(garden.seeds)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) total += Math.floor(v);
    }
  }
  if (Array.isArray(garden.plots)) {
    for (const p of garden.plots) {
      if (p && typeof p.species === 'string' && p.species.length > 0 && !p.gone) total += 1;
    }
  }

  const start = Math.abs(Math.floor(seed)) % ANIMAL_KINDS.length;
  const base = Math.floor(total / ANIMAL_KINDS.length);
  const extra = total % ANIMAL_KINDS.length;
  for (let i = 0; i < ANIMAL_KINDS.length; i++) {
    const kind = ANIMAL_KINDS[(start + i) % ANIMAL_KINDS.length];
    eggs[kind] = base + (i < extra ? 1 : 0);
  }
  return { eggs, animals: [] };
}

export function normalizeMeadow(
  rawMeadow: Partial<Meadow> | undefined,
  rawGarden: LegacyGarden | undefined,
  seed: number,
  now: number,
): Meadow {
  if (!rawMeadow && rawGarden) return migrateLegacyGarden(rawGarden, seed);
  const eggs = emptyEggs();
  if (rawMeadow?.eggs) {
    for (const k of ANIMAL_KINDS) {
      const v = rawMeadow.eggs[k];
      eggs[k] = typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
    }
  }
  const animals: MeadowAnimal[] = [];
  if (Array.isArray(rawMeadow?.animals)) {
    for (let i = 0; i < rawMeadow.animals.length && animals.length < MAX_ANIMALS; i++) {
      const a = rawMeadow.animals[i];
      if (!a || !isAnimalKind(a.kind)) continue;
      const placedAt = typeof a.placedAt === 'number' && Number.isFinite(a.placedAt) ? a.placedAt : now;
      const hatchedAt =
        typeof a.hatchedAt === 'number' && Number.isFinite(a.hatchedAt)
          ? a.hatchedAt
          : placedAt + EGG_HATCH_MS;
      animals.push({
        id: typeof a.id === 'string' && a.id ? a.id : `${a.kind}-${placedAt}-${i}`,
        kind: a.kind,
        x: typeof a.x === 'number' && Number.isFinite(a.x) ? Math.max(0, Math.round(a.x)) : 80,
        placedAt,
        hatchedAt,
      });
    }
  }
  return { eggs, animals };
}
