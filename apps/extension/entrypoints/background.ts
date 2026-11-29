import { TICK_INTERVAL_MS, coverage, reduce, tick, type RuntimeMessage, type TtgState } from '@ttg/core';
import { loadState, saveState } from '@/lib/store';

/**
 * The single clock (SPEC §8): grass growth, reminders, away time for flowers, daily rollups.
 * All writes go through `mutate`, serialised so concurrent messages never clobber each other.
 */
export default defineBackground(() => {
  let queue: Promise<TtgState> = loadState();

  function mutate(fn: (s: TtgState) => TtgState): Promise<TtgState> {
    queue = queue
      .catch(() => loadState())
      .then(async () => {
        const prev = await loadState();
        const next = fn(prev);
        await saveState(next, prev);
        void updateBadge(next);
        return next;
      });
    return queue;
  }

  const ICON_SIZES = [16, 32, 48, 96, 128] as const;
  function iconPath(disabled: boolean): Record<string, string> {
    const suffix = disabled ? '-disabled' : '';
    return Object.fromEntries(ICON_SIZES.map((n) => [String(n), `icon/${n}${suffix}.png`]));
  }

  async function updateBadge(s: TtgState) {
    const pct = Math.round(coverage(s.grassState.columns) * 100);
    try {
      await browser.action.setIcon({ path: iconPath(!s.settings.extensionEnabled) });
      if (!s.settings.extensionEnabled) {
        // Distinct from the overlay-pause "OFF" badge: grey icon + "X".
        await browser.action.setBadgeText({ text: 'X' });
        await browser.action.setBadgeBackgroundColor({ color: '#3a3a3a' });
        await browser.action.setBadgeTextColor?.({ color: '#e6e6e6' });
      } else if (!s.settings.overlayEnabled) {
        await browser.action.setBadgeText({ text: 'OFF' });
        await browser.action.setBadgeBackgroundColor({ color: '#5a3a20' });
        await browser.action.setBadgeTextColor?.({ color: '#fff4d8' });
      } else {
        await browser.action.setBadgeText({ text: `${pct}%` });
        await browser.action.setBadgeBackgroundColor({ color: s.meta.reminderDue ? '#e05040' : '#2f7a38' });
        await browser.action.setBadgeTextColor?.({ color: '#ffffff' });
      }
    } catch {
      /* badge / icon APIs are best-effort */
    }
  }

  browser.runtime.onStartup.addListener(() => {
    // Everything since the last tick was browser-closed time: grass stays frozen, flowers grow.
    void mutate((s) => tick(s, Date.now(), true));
  });
  browser.runtime.onInstalled.addListener(() => {
    void mutate((s) => tick(s, Date.now()));
  });

  void browser.alarms.create('ttg-tick', { periodInMinutes: TICK_INTERVAL_MS / 60_000 });
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'ttg-tick') void mutate((s) => tick(s, Date.now()));
  });

  browser.runtime.onMessage.addListener((msg: RuntimeMessage) => {
    if (!msg || typeof msg !== 'object') return undefined;
    // Read-only: a fresh view with elapsed time applied, but no write (avoids storage-change feedback loops).
    if (msg.kind === 'ttg:getState')
      return queue
        .catch(() => undefined)
        .then(() => loadState())
        .then((s) => tick(s, Date.now()));
    if (msg.kind === 'ttg:action') {
      return mutate((s) => {
        const now = Date.now();
        return reduce(tick(s, now), msg.action, now);
      });
    }
    return undefined;
  });

  // Worker woke up (e.g. after suspension): apply elapsed open time right away.
  void mutate((s) => tick(s, Date.now()));
});
