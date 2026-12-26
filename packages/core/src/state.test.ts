import { describe, expect, it } from 'vitest';
import { HOUR, MINUTE } from './constants';
import { dayKey } from './dates';
import { coverage, scrollPxToFull } from './growth';
import { streak } from './stats';
import {
  defaultSettings,
  defaultState,
  isQualifyingBreak,
  normalize,
  reduce,
  sanitizeSettings,
  tick,
} from './state';

const T0 = new Date(2026, 10, 28, 9, 0).getTime();
const openFor = (minutes: number, s = defaultState(T0)) => {
  for (let i = 1; i <= minutes * 2; i++) s = tick(s, s.meta.lastTickAt + 30_000);
  return s;
};

describe('reminders', () => {
  it('fires after reminderMinutes of browser-open time, and snooze gives 5 more minutes', () => {
    let s = openFor(19);
    expect(s.meta.reminderDue).toBe(false);
    s = openFor(1, s);
    expect(s.meta.reminderDue).toBe(true);
    s = reduce(s, { type: 'snoozeReminder' }, s.meta.lastTickAt);
    expect(s.meta.reminderDue).toBe(false);
    expect(openFor(4, s).meta.reminderDue).toBe(false);
    expect(openFor(5, s).meta.reminderDue).toBe(true);
  });

  it('does not fire while disabled, and a break resets the timer', () => {
    let s = defaultState(T0);
    s = reduce(s, { type: 'updateSettings', patch: { reminderEnabled: false } }, T0);
    expect(openFor(60, s).meta.reminderDue).toBe(false);
    const due = openFor(25);
    const after = reduce(due, { type: 'break' }, due.meta.lastTickAt);
    expect(after.meta.reminderDue).toBe(false);
    expect(after.meta.reminderOpenMs).toBe(0);
  });
});

describe('breaks and stats', () => {
  it('qualifies after 15 s of care or a 20% cut', () => {
    expect(isQualifyingBreak(15_000, 0.5, 0.5)).toBe(true);
    expect(isQualifyingBreak(3_000, 0.6, 0.38)).toBe(true);
    expect(isQualifyingBreak(3_000, 0.6, 0.5)).toBe(false);
  });

  it('rolls browser minutes into the local day and counts a break streak', () => {
    const s = openFor(10);
    expect(s.statsDaily[dayKey(T0)].browserMinutes).toBeCloseTo(10);
    const stats = {
      '2026-11-26': {
        date: '2026-11-26',
        browserMinutes: 5,
        breaks: 1,
        seedsEarned: 0,
        mowSeconds: 0,
        pullCount: 0,
        scrollPx: 0,
      },
      '2026-11-27': {
        date: '2026-11-27',
        browserMinutes: 5,
        breaks: 2,
        seedsEarned: 0,
        mowSeconds: 0,
        pullCount: 0,
        scrollPx: 0,
      },
    };
    expect(streak(stats, '2026-11-28')).toBe(2);
    expect(streak(stats, '2026-11-30')).toBe(0);
  });

  it('sanitizes settings into the allowed ranges', () => {
    const s = reduce(
      defaultState(T0),
      { type: 'updateSettings', patch: { growthMinutesToFull: 3, reminderMinutes: 999 } },
      T0,
    );
    expect(s.settings.growthMinutesToFull).toBe(15);
    expect(s.settings.reminderMinutes).toBe(60);
  });

  it('defaults wind to gentle and clamps unknown values', () => {
    expect(defaultSettings().wind).toBe('gentle');
    expect(defaultState(T0).settings.wind).toBe('gentle');
    expect(sanitizeSettings({ ...defaultSettings(), wind: 'calm' }).wind).toBe('calm');
    expect(sanitizeSettings({ ...defaultSettings(), wind: 'off' }).wind).toBe('off');
    expect(sanitizeSettings({ ...defaultSettings(), wind: 'breezy' }).wind).toBe('breezy');
    expect(sanitizeSettings({ ...defaultSettings(), wind: 'gale' as never }).wind).toBe('gentle');
    const next = reduce(defaultState(T0), { type: 'updateSettings', patch: { wind: 'off' } }, T0);
    expect(next.settings.wind).toBe('off');
    expect(normalize({ settings: { wind: 'nope' } } as never, T0).settings.wind).toBe('gentle');
  });
});

describe('extensionEnabled', () => {
  it('defaults to on, and missing stored values stay on', () => {
    expect(defaultSettings().extensionEnabled).toBe(true);
    expect(defaultState(T0).settings.extensionEnabled).toBe(true);
    expect(sanitizeSettings({ ...defaultSettings(), extensionEnabled: false }).extensionEnabled).toBe(false);
    expect(normalize({ settings: {} } as never, T0).settings.extensionEnabled).toBe(true);
  });

  it('does not grow grass, count browser time, or fire reminders while disabled', () => {
    let s = defaultState(T0);
    s = reduce(s, { type: 'updateSettings', patch: { extensionEnabled: false } }, T0);
    const before = coverage(s.grassState.columns);
    s = openFor(60, s);
    expect(coverage(s.grassState.columns)).toBe(before);
    expect(s.statsDaily[dayKey(T0)]).toBeUndefined();
    expect(s.meta.reminderDue).toBe(false);
    expect(s.meta.reminderOpenMs).toBe(0);
  });

  it('does not count a disabled gap as open or away time after re-enable', () => {
    let s = reduce(defaultState(T0), { type: 'updateSettings', patch: { growthMode: 'screentime' } }, T0);
    s = openFor(10, s);
    const cols = s.grassState.columns.slice();
    const mins = s.statsDaily[dayKey(T0)]!.browserMinutes;
    const tOff = s.meta.lastTickAt;
    s = reduce(tick(s, tOff), { type: 'updateSettings', patch: { extensionEnabled: false } }, tOff);
    const tOn = tOff + 3 * HOUR;
    s = tick(s, tOn);
    expect(s.grassState.columns).toEqual(cols);
    expect(s.statsDaily[dayKey(T0)]!.browserMinutes).toBeCloseTo(mins);
    // Re-enable through the same tick-then-reduce path the background uses.
    s = reduce(tick(s, tOn), { type: 'updateSettings', patch: { extensionEnabled: true } }, tOn);
    expect(s.settings.extensionEnabled).toBe(true);
    expect(s.meta.lastTickAt).toBe(tOn);
    s = tick(s, tOn + MINUTE);
    expect(s.statsDaily[dayKey(T0)]!.browserMinutes).toBeCloseTo(mins + 1);
    expect(coverage(s.grassState.columns)).toBeGreaterThan(coverage(cols));
  });

  it('does not advance flowers during a disabled away gap', () => {
    let s = defaultState(T0);
    s = {
      ...s,
      garden: {
        ...s.garden,
        seeds: { ...s.garden.seeds, poppy: 1 },
      },
    };
    s = reduce(s, { type: 'plant', plotId: 0, kind: 'poppy' }, T0);
    expect(s.garden.plots[0]!.stage).toBe('seed');
    expect(s.garden.plots[0]!.awayMs).toBe(0);
    const tOff = T0;
    s = reduce(tick(s, tOff), { type: 'updateSettings', patch: { extensionEnabled: false } }, tOff);
    s = tick(s, tOff + 16 * HOUR, true);
    expect(s.garden.plots[0]!.stage).toBe('seed');
    expect(s.garden.plots[0]!.awayMs).toBe(0);
    const tOn = tOff + 16 * HOUR;
    s = reduce(tick(s, tOn), { type: 'updateSettings', patch: { extensionEnabled: true } }, tOn);
    expect(s.settings.extensionEnabled).toBe(true);
    expect(s.meta.lastTickAt).toBe(tOn);
    expect(s.garden.plots[0]!.stage).toBe('seed');
    expect(s.garden.plots[0]!.awayMs).toBe(0);
  });

  it('blocks care actions and seed rewards while disabled', () => {
    let s = defaultState(T0);
    s = reduce(s, { type: 'updateSettings', patch: { seedPick: 'choose' } }, T0);
    s = reduce(s, { type: 'break' }, T0);
    expect(s.meta.pendingRewards).toBe(1);
    s = reduce(s, { type: 'updateSettings', patch: { extensionEnabled: false } }, T0);
    expect(reduce(s, { type: 'break' }, T0).meta.pendingRewards).toBe(1);
    expect(reduce(s, { type: 'claimReward', kind: 'poppy' }, T0).garden.seeds.poppy).toBe(0);
    expect(reduce(s, { type: 'mow', from: 0, to: 1, height: 0 }, T0).grassState.columns).toEqual(
      s.grassState.columns,
    );
  });
});

describe('growth modes', () => {
  it('does not grow grass in paused mode, while screen-time and reminders still tick only in screentime', () => {
    let paused = defaultState(T0);
    paused = reduce(paused, { type: 'updateSettings', patch: { growthMode: 'paused' } }, T0);
    paused = openFor(10, paused);
    expect(coverage(paused.grassState.columns)).toBe(0);
    expect(paused.statsDaily[dayKey(T0)].browserMinutes).toBeCloseTo(10);
    expect(paused.meta.reminderDue).toBe(false);

    let scroll = defaultState(T0);
    scroll = reduce(scroll, { type: 'updateSettings', patch: { growthMode: 'scrolling' } }, T0);
    scroll = openFor(10, scroll);
    expect(coverage(scroll.grassState.columns)).toBe(0);
    const half = scrollPxToFull('normal') / 2;
    scroll = reduce(scroll, { type: 'scroll', dy: half, screenH: 900 }, T0);
    expect(coverage(scroll.grassState.columns)).toBeCloseTo(0.5);
  });

  it('applies the scroll growth-speed preset and migrates a missing value to Normal', () => {
    expect(defaultSettings().scrollGrowthSpeed).toBe('normal');
    expect(sanitizeSettings({ ...defaultSettings(), scrollGrowthSpeed: 'fast' }).scrollGrowthSpeed).toBe(
      'fast',
    );
    expect(
      sanitizeSettings({ ...defaultSettings(), scrollGrowthSpeed: 'zip' as never }).scrollGrowthSpeed,
    ).toBe('normal');
    expect(normalize({ settings: {} } as never, T0).settings.scrollGrowthSpeed).toBe('normal');

    let fast = reduce(defaultState(T0), { type: 'updateSettings', patch: { scrollGrowthSpeed: 'fast' } }, T0);
    fast = reduce(fast, { type: 'scroll', dy: scrollPxToFull('fast'), screenH: 800 }, T0);
    expect(coverage(fast.grassState.columns)).toBeCloseTo(1);

    let slow = reduce(defaultState(T0), { type: 'updateSettings', patch: { scrollGrowthSpeed: 'slow' } }, T0);
    slow = reduce(slow, { type: 'scroll', dy: scrollPxToFull('fast'), screenH: 800 }, T0);
    expect(coverage(slow.grassState.columns)).toBeCloseTo(0.25);
  });

  it('grows at a custom metre rate and keeps the last valid custom value on bad input', () => {
    expect(defaultSettings().scrollMetersToFull).toBe(200);
    expect(
      normalize({ settings: { scrollGrowthSpeed: 'normal' } } as never, T0).settings.scrollGrowthSpeed,
    ).toBe('normal');
    expect(
      normalize({ settings: { scrollGrowthSpeed: 'normal' } } as never, T0).settings.scrollMetersToFull,
    ).toBe(200);

    let s = reduce(
      defaultState(T0),
      { type: 'updateSettings', patch: { scrollGrowthSpeed: 'custom', scrollMetersToFull: 250 } },
      T0,
    );
    expect(s.settings.scrollGrowthSpeed).toBe('custom');
    expect(s.settings.scrollMetersToFull).toBe(250);
    s = reduce(s, { type: 'scroll', dy: scrollPxToFull('custom', 250), screenH: 800 }, T0);
    expect(coverage(s.grassState.columns)).toBeCloseTo(1);

    s = reduce(s, { type: 'updateSettings', patch: { scrollMetersToFull: Number.NaN } }, T0);
    expect(s.settings.scrollMetersToFull).toBe(250);
    s = reduce(s, { type: 'updateSettings', patch: { scrollMetersToFull: 4 } }, T0);
    expect(s.settings.scrollMetersToFull).toBe(10);
    s = reduce(s, { type: 'updateSettings', patch: { scrollMetersToFull: 50_000 } }, T0);
    expect(s.settings.scrollMetersToFull).toBe(10_000);
  });

  it('records scroll distance in screen-time mode without growing grass', () => {
    let s = defaultState(T0);
    s = reduce(s, { type: 'updateSettings', patch: { growthMode: 'screentime' } }, T0);
    s = reduce(s, { type: 'scroll', dy: 10_000, screenH: 800 }, T0);
    expect(coverage(s.grassState.columns)).toBe(0);
    expect(s.statsDaily[dayKey(T0)].scrollPx).toBe(10_000);
    expect(s.meta.scrollPxTotal).toBe(10_000);
  });

  it('defaults growth to scrolling for new installs and keeps a stored screen-time setting', () => {
    expect(defaultSettings().growthMode).toBe('scrolling');
    expect(defaultSettings().showScrollDistance).toBe(true);
    expect(sanitizeSettings({ ...defaultSettings(), growthMode: 'screentime' }).growthMode).toBe(
      'screentime',
    );
    expect(normalize({ settings: { growthMode: 'screentime' } } as never, T0).settings.growthMode).toBe(
      'screentime',
    );
  });
});

describe('random seed pick', () => {
  it('awards a kind immediately on a break when seedPick is random (the default)', () => {
    let s = defaultState(T0);
    expect(s.settings.seedPick).toBe('random');
    s = reduce(s, { type: 'break', roll: 0.15 }, T0);
    expect(s.meta.pendingRewards).toBe(0);
    expect(s.meta.lastClaimedKind).toBeTruthy();
    expect(s.garden.seeds[s.meta.lastClaimedKind!]).toBe(1);
    expect(s.statsDaily[dayKey(T0)].seedsEarned).toBe(1);
    expect(s.statsDaily[dayKey(T0)].breaks).toBe(1);
  });

  it('the same roll always awards the same kind, and choose mode leaves the pick to the user', () => {
    const a = reduce(defaultState(T0), { type: 'break', roll: 0.8 }, T0);
    const b = reduce(defaultState(T0), { type: 'break', roll: 0.8 }, T0);
    expect(a.meta.lastClaimedKind).toBe(b.meta.lastClaimedKind);
    let s = reduce(defaultState(T0), { type: 'updateSettings', patch: { seedPick: 'choose' } }, T0);
    s = reduce(s, { type: 'break' }, T0);
    expect(s.meta.pendingRewards).toBe(1);
    expect(s.meta.lastClaimedKind).toBeNull();
    s = reduce(s, { type: 'claimReward', kind: 'cosmos' }, T0);
    expect(s.garden.seeds.cosmos).toBe(1);
    expect(s.meta.pendingRewards).toBe(0);
    expect(s.meta.lastClaimedKind).toBeNull();
    s = reduce(s, { type: 'dismissReward' }, T0);
    expect(s.meta.lastClaimedKind).toBeNull();
  });

  it('a celebrate claim (choose-mode timeout / pick-for-me) sets lastClaimedKind for the confirmation card', () => {
    let s = reduce(defaultState(T0), { type: 'updateSettings', patch: { seedPick: 'choose' } }, T0);
    s = reduce(s, { type: 'break' }, T0);
    s = reduce(s, { type: 'claimReward', kind: 'daisy', celebrate: true }, T0);
    expect(s.garden.seeds.daisy).toBe(1);
    expect(s.meta.pendingRewards).toBe(0);
    expect(s.meta.lastClaimedKind).toBe('daisy');
  });

  it('defaults tool size to medium and clamps unknown values', () => {
    expect(defaultSettings().toolSize).toBe('medium');
    expect(defaultState(T0).settings.toolSize).toBe('medium');
    for (const size of ['small', 'medium', 'large', 'xl'] as const) {
      expect(sanitizeSettings({ ...defaultSettings(), toolSize: size }).toolSize).toBe(size);
    }
    expect(sanitizeSettings({ ...defaultSettings(), toolSize: 'huge' as never }).toolSize).toBe('medium');
    const next = reduce(defaultState(T0), { type: 'updateSettings', patch: { toolSize: 'xl' } }, T0);
    expect(next.settings.toolSize).toBe('xl');
    expect(normalize({ settings: {} } as never, T0).settings.toolSize).toBe('medium');
    expect(normalize({ settings: { toolSize: 'small' } } as never, T0).settings.toolSize).toBe('small');
  });
});
