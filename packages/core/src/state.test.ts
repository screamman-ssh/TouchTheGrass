import { describe, expect, it } from 'vitest';
import { dayKey } from './dates';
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
      },
      '2026-11-27': {
        date: '2026-11-27',
        browserMinutes: 5,
        breaks: 2,
        seedsEarned: 0,
        mowSeconds: 0,
        pullCount: 0,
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
