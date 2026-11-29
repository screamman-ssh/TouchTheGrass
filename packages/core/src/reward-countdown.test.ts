import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pickSeedKind } from './garden';
import { REWARD_CHOOSE_MS } from './constants';
import { startVisibleCountdown } from './reward-countdown';

describe('choose-mode reward countdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-29T08:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('times out after 15s of visible time and the caller makes a weighted random pick', () => {
    const seeds = { poppy: 5, daisy: 5, cornflower: 0, cosmos: 5, marigold: 5, lavender: 5, clover: 5 };
    let timedOut = false;
    let picked: ReturnType<typeof pickSeedKind> | null = null;
    const clock = startVisibleCountdown({
      durationMs: REWARD_CHOOSE_MS,
      isVisible: () => true,
      onTimeout: () => {
        timedOut = true;
        // Deterministic roll: cornflower has the fewest seeds, so weight wins.
        picked = pickSeedKind(seeds, 0.3);
      },
    });

    vi.advanceTimersByTime(14_900);
    expect(timedOut).toBe(false);
    expect(clock.remaining()).toBeGreaterThan(0);

    vi.advanceTimersByTime(200);
    expect(timedOut).toBe(true);
    expect(clock.remaining()).toBe(0);
    expect(picked).toBe('cornflower');
  });

  it('does not count down while the tab is hidden, then resumes', () => {
    let visible = true;
    const onTimeout = vi.fn();
    const onTick = vi.fn();
    startVisibleCountdown({
      durationMs: REWARD_CHOOSE_MS,
      isVisible: () => visible,
      onTick,
      onTimeout,
    });

    vi.advanceTimersByTime(5_000);
    expect(onTimeout).not.toHaveBeenCalled();

    visible = false;
    vi.advanceTimersByTime(20_000);
    expect(onTimeout).not.toHaveBeenCalled();

    visible = true;
    vi.advanceTimersByTime(9_900);
    expect(onTimeout).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });
});
