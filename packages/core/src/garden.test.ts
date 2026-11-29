import { describe, expect, it } from 'vitest';
import { HOUR, MAX_SEEDS } from './constants';
import {
  advanceFlowers,
  applyNeglect,
  awardSeed,
  emptyGarden,
  pickSeedKind,
  plant,
  plotCssX,
  plotStatus,
  seedPickWeights,
  totalSeeds,
  water,
} from './garden';
import { defaultState, reduce } from './state';

const T = new Date(2026, 10, 28, 10, 0).getTime();

describe('seeds', () => {
  it('awards one seed of the chosen kind and caps the pouch at 99', () => {
    let g = emptyGarden();
    g = awardSeed(g, 'poppy').garden;
    expect(g.seeds.poppy).toBe(1);
    g = { ...g, seeds: { ...g.seeds, daisy: MAX_SEEDS - 1 } };
    const r = awardSeed(g, 'clover');
    expect(r.awarded).toBe(0);
    expect(totalSeeds(r.garden)).toBe(MAX_SEEDS);
  });

  it('a qualifying break gives a pending reward that is claimed as a chosen kind', () => {
    let s = defaultState(T);
    s = reduce(s, { type: 'updateSettings', patch: { seedPick: 'choose' } }, T);
    s = reduce(s, { type: 'break' }, T);
    expect(s.meta.pendingRewards).toBe(1);
    s = reduce(s, { type: 'claimReward', kind: 'lavender' }, T);
    expect(s.garden.seeds.lavender).toBe(1);
    expect(s.meta.pendingRewards).toBe(0);
    // no reward left → claiming does nothing
    expect(reduce(s, { type: 'claimReward', kind: 'poppy' }, T).garden.seeds.poppy).toBe(0);
  });
});

describe('flowers', () => {
  const seeded = () => awardSeed(emptyGarden(), 'cosmos').garden;

  it('planting spends a seed and only works on a free plot', () => {
    const g = plant(seeded(), 3, 'cosmos', T, '2026-11-28');
    expect(g.seeds.cosmos).toBe(0);
    expect(g.plots[3].species).toBe('cosmos');
    expect(plant(g, 3, 'cosmos', T, '2026-11-28')).toBe(g);
  });

  it('grows one stage per 8 h away', () => {
    let g = plant(seeded(), 0, 'cosmos', T, '2026-11-28');
    g = advanceFlowers(g, 9 * HOUR);
    expect(g.plots[0].stage).toBe('sprout');
    g = advanceFlowers(g, 7 * HOUR);
    expect(g.plots[0].stage).toBe('bloom');
  });

  it('thirsty after a day, wilts after a missed day, is lost after a second, then the plot frees', () => {
    const g = plant(seeded(), 0, 'cosmos', T, '2026-11-28');
    expect(plotStatus(g.plots[0], '2026-11-28')).toBe('watered');
    expect(plotStatus(g.plots[0], '2026-11-29')).toBe('thirsty');
    const wilted = applyNeglect(g, '2026-11-30');
    expect(wilted.plots[0].wilted).toBe(true);
    const saved = water(wilted, 0, '2026-11-30');
    expect(saved.plots[0].wilted).toBe(false);
    const lost = applyNeglect(wilted, '2026-12-01');
    expect(lost.plots[0].gone).toBe(true);
    const replant = plant(awardSeed(lost, 'poppy').garden, 0, 'poppy', T, '2026-12-01');
    expect(replant.plots[0].species).toBe('poppy');
    expect(replant.plots[0].gone).toBe(false);
  });
});

describe('reward seed pick', () => {
  it('prefers kinds the pouch has fewest of, and is deterministic for a roll', () => {
    const counts = {
      poppy: 5,
      daisy: 0,
      cornflower: 2,
      cosmos: 2,
      marigold: 2,
      lavender: 2,
      clover: 2,
    };
    const weights = seedPickWeights(counts);
    expect(weights[1]).toBeGreaterThan(weights[0]); // daisy > poppy
    expect(pickSeedKind(counts, 0)).toBe('poppy'); // first kind, but poppy has low weight...
    // roll 0 starts at the first kind; even with low weight it can still be hit only if roll is tiny
    // A mid roll should land on daisy (the heaviest). Probe by scanning.
    const hits = new Map();
    for (let i = 0; i < 1000; i++) {
      const k = pickSeedKind(counts, (i + 0.5) / 1000);
      hits.set(k, (hits.get(k) ?? 0) + 1);
    }
    expect(hits.get('daisy')).toBeGreaterThan(hits.get('poppy'));
    expect(pickSeedKind(counts, 0.3)).toBe(pickSeedKind(counts, 0.3));
  });

  it('places plots at fixed CSS x from the left so every tab agrees', () => {
    expect(plotCssX(0)).toBe(80 + 48);
    expect(plotCssX(1) - plotCssX(0)).toBe(96);
  });
});
