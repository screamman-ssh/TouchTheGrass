import { describe, expect, it } from 'vitest';
import { HOUR, MAX_SEEDS } from './constants';
import {
  advanceFlowers,
  applyNeglect,
  awardSeed,
  emptyGarden,
  plant,
  plotStatus,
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
