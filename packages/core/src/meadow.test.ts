import { describe, expect, it } from 'vitest';
import { ANIMAL_KINDS, EGG_HATCH_MS, MAX_ANIMALS, MAX_EGGS, SCHEMA_VERSION } from './constants';
import {
  awardEgg,
  eggPickWeights,
  emptyMeadow,
  migrateLegacyGarden,
  pickAnimalKind,
  pickupAnimal,
  placeEgg,
  removeAnimal,
  totalEggs,
} from './meadow';
import { normalize, reduce } from './state';

const T0 = new Date(2026, 11, 27, 10, 0).getTime();

describe('meadow eggs and animals', () => {
  it('awards eggs up to MAX_EGGS', () => {
    let m = emptyMeadow();
    for (let i = 0; i < MAX_EGGS; i++) {
      const res = awardEgg(m, ANIMAL_KINDS[i % ANIMAL_KINDS.length]);
      expect(res.awarded).toBe(1);
      m = res.meadow;
    }
    expect(totalEggs(m)).toBe(MAX_EGGS);
    const full = awardEgg(m, 'frog');
    expect(full.awarded).toBe(0);
    expect(totalEggs(full.meadow)).toBe(MAX_EGGS);
  });

  it('places an egg with hatch timestamp and decrements inventory', () => {
    let m = awardEgg(emptyMeadow(), 'frog').meadow;
    m = placeEgg(m, 'frog', 240.4, T0);
    expect(m.eggs.frog).toBe(0);
    expect(m.animals).toHaveLength(1);
    expect(m.animals[0]).toMatchObject({
      kind: 'frog',
      x: 240,
      placedAt: T0,
      hatchedAt: T0 + EGG_HATCH_MS,
    });
  });

  it('ignores placing when none left or meadow is at MAX_ANIMALS', () => {
    const empty = emptyMeadow();
    expect(placeEgg(empty, 'snail', 100, T0)).toBe(empty);

    let m = emptyMeadow();
    for (let i = 0; i < MAX_ANIMALS + 2; i++) m = awardEgg(m, 'turtle').meadow;
    for (let i = 0; i < MAX_ANIMALS; i++) m = placeEgg(m, 'turtle', 50 + i * 20, T0 + i);
    expect(m.animals).toHaveLength(MAX_ANIMALS);
    const afterFull = placeEgg(m, 'turtle', 500, T0 + 100);
    expect(afterFull).toBe(m);
  });

  it('returns an animal to an unplaced egg of the same species without losing eggs at cap', () => {
    let m = emptyMeadow();
    for (let i = 0; i < MAX_EGGS; i++) m = awardEgg(m, 'duckling').meadow;
    m = placeEgg(m, 'duckling', 200, T0);
    m = awardEgg(m, 'frog').meadow;
    expect(totalEggs(m)).toBe(MAX_EGGS);
    const id = m.animals[0].id;

    const returned = pickupAnimal(m, id);
    expect(returned.animals).toHaveLength(0);
    expect(returned.eggs.duckling).toBe(m.eggs.duckling + 1);
    expect(totalEggs(returned)).toBe(MAX_EGGS + 1);
    expect(pickupAnimal(returned, 'missing-id')).toBe(returned);
  });

  it('weights fewer-owned kinds higher in pickAnimalKind', () => {
    const counts = emptyMeadow().eggs;
    counts.frog = 5;
    const w = eggPickWeights(counts);
    expect(w[0]).toBeLessThan(w[1]);
    expect(ANIMAL_KINDS).toContain(pickAnimalKind(counts, 0.5));
  });
});

describe('legacy garden migration', () => {
  it('converts unused seeds and active planted flowers one-to-one into unplaced eggs', () => {
    const legacy = {
      seeds: { poppy: 3, daisy: 2, clover: 0 },
      plots: [
        { id: 0, species: 'poppy', stage: 'bloom', gone: false },
        { id: 1, species: 'daisy', stage: 'sprout', gone: false },
        { id: 2, species: 'marigold', stage: 'bloom', gone: true },
        { id: 3, species: null, stage: 'seed', gone: false },
      ],
    };
    const migrated = migrateLegacyGarden(legacy, 42);
    expect(totalEggs(migrated)).toBe(7);
    expect(migrated.animals).toEqual([]);
  });

  it('is idempotent and preserves grass, settings, and stats in normalize', () => {
    const raw = {
      settings: { locale: 'th', seedPick: 'choose', reminderMinutes: 30 },
      grassState: { columns: [0.4, 0.5], updatedAt: T0 - 1000, seed: 123 },
      garden: {
        seeds: { poppy: 4, cosmos: 1 },
        plots: [{ id: 0, species: 'lavender', stage: 'bloom', gone: false }],
      },
      statsDaily: {
        '2026-12-27': {
          date: '2026-12-27',
          browserMinutes: 12,
          breaks: 2,
          seedsEarned: 3,
          mowSeconds: 45,
          pullCount: 4,
          scrollPx: 9000,
        },
      },
      meta: {
        schemaVersion: 2,
        installedAt: T0 - 5000,
        lastTickAt: T0 - 1000,
        tool: 'can',
        seed: 'poppy',
        scrollPxTotal: 50000,
      },
    };

    const first = normalize(raw as never, T0);
    expect(first.meta.schemaVersion).toBe(SCHEMA_VERSION);
    expect(first.settings.locale).toBe('th');
    expect(first.settings.eggPick).toBe('choose');
    expect(first.settings.reminderMinutes).toBe(30);
    expect(first.grassState.seed).toBe(123);
    expect(first.meta.tool).toBe('off');
    expect(first.meta.scrollPxTotal).toBe(50000);
    expect(first.statsDaily['2026-12-27'].eggsEarned).toBe(3);
    expect(totalEggs(first.meadow)).toBe(6);

    // Calling normalize again (even if legacy garden key is still in storage) must not re-migrate.
    const second = normalize({ ...first, garden: raw.garden } as never, T0 + 1000);
    expect(second.meadow).toEqual(first.meadow);
    expect(totalEggs(second.meadow)).toBe(6);
  });

  it('preserves all legacy rewards even when total exceeds MAX_EGGS', () => {
    const legacy = {
      seeds: { poppy: 60, daisy: 39 },
      plots: Array.from({ length: 12 }, (_, id) => ({ id, species: 'poppy', stage: 'bloom', gone: false })),
    };
    const migrated = migrateLegacyGarden(legacy, 7);
    expect(totalEggs(migrated)).toBe(111);
    expect(totalEggs(migrated)).toBeGreaterThan(MAX_EGGS);

    const reloaded = normalize({ meadow: migrated } as never, T0);
    expect(totalEggs(reloaded.meadow)).toBe(111);
  });
});

describe('permanent animal removal', () => {
  it('removes a hatched animal or unhatched egg without returning an egg or touching other animals', () => {
    let m = emptyMeadow();
    m = awardEgg(m, 'frog').meadow;
    m = awardEgg(m, 'rabbit').meadow;
    m = placeEgg(m, 'frog', 100, T0);
    m = placeEgg(m, 'rabbit', 220, T0 + 1000);
    expect(m.animals).toHaveLength(2);
    expect(totalEggs(m)).toBe(0);

    const frogId = m.animals[0].id;
    const rabbitId = m.animals[1].id;

    // Unknown id is a no-op.
    expect(removeAnimal(m, 'missing')).toBe(m);

    // Removing one animal leaves eggs at 0 and keeps the other animal intact.
    const afterOne = removeAnimal(m, frogId);
    expect(afterOne.animals.map((a) => a.id)).toEqual([rabbitId]);
    expect(afterOne.eggs.frog).toBe(0);
    expect(totalEggs(afterOne)).toBe(0);

    // Also removes an unhatched placed egg cleanly.
    const afterTwo = removeAnimal(afterOne, rabbitId);
    expect(afterTwo.animals).toHaveLength(0);
    expect(totalEggs(afterTwo)).toBe(0);
  });

  it('reduces removeAnimal without touching grass columns and blocks it when disabled', () => {
    let s = normalize({}, T0);
    s = {
      ...s,
      grassState: { ...s.grassState, columns: s.grassState.columns.map(() => 0.75) },
      meadow: {
        eggs: { ...s.meadow.eggs, frog: 1 },
        animals: [
          { id: 'frog-1', kind: 'frog', x: 120, placedAt: T0 - 5000, hatchedAt: T0 - 2000 },
          { id: 'snail-1', kind: 'snail', x: 240, placedAt: T0, hatchedAt: T0 + 2800 },
        ],
      },
    };
    const colsBefore = s.grassState.columns.slice();

    const removed = reduce(s, { type: 'removeAnimal', id: 'frog-1' }, T0 + 10);
    expect(removed.meadow.animals.map((a) => a.id)).toEqual(['snail-1']);
    expect(removed.meadow.eggs.frog).toBe(1);
    expect(removed.grassState.columns).toEqual(colsBefore);

    const disabled = { ...removed, settings: { ...removed.settings, extensionEnabled: false } };
    const blocked = reduce(disabled, { type: 'removeAnimal', id: 'snail-1' }, T0 + 20);
    expect(blocked.meadow.animals.map((a) => a.id)).toEqual(['snail-1']);
  });
});
