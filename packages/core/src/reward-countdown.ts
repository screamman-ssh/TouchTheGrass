/**
 * Visible-time countdown: milliseconds only elapse while `isVisible()` is true
 * (so a hidden tab does not burn the timer). Used by the choose-mode seed card.
 */
export interface VisibleCountdownOpts {
  durationMs: number;
  /** Tick interval; default 100ms. */
  intervalMs?: number;
  isVisible: () => boolean;
  onTick?: (remainingMs: number) => void;
  onTimeout: () => void;
  now?: () => number;
}

export interface VisibleCountdown {
  stop(): void;
  remaining(): number;
}

export function startVisibleCountdown(opts: VisibleCountdownOpts): VisibleCountdown {
  const intervalMs = opts.intervalMs ?? 100;
  const now = opts.now ?? (() => Date.now());
  let remainingMs = Math.max(0, opts.durationMs);
  let last = now();
  let stopped = false;

  const tick = () => {
    if (stopped) return;
    const t = now();
    const dt = Math.max(0, t - last);
    last = t;
    if (!opts.isVisible()) {
      opts.onTick?.(remainingMs);
      return;
    }
    remainingMs = Math.max(0, remainingMs - dt);
    opts.onTick?.(remainingMs);
    if (remainingMs <= 0) {
      stop();
      opts.onTimeout();
    }
  };

  const id = setInterval(tick, intervalMs);

  function stop() {
    if (stopped) return;
    stopped = true;
    clearInterval(id);
  }

  return {
    stop,
    remaining: () => remainingMs,
  };
}
