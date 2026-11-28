import {
  BRIDGE_SOURCE_EXT,
  BRIDGE_VERSION,
  isBridgeRequest,
  isOfficialPage,
  type BridgeResponse,
} from '@ttg/core';
import { dispatch, getState, onStateChange } from '@/lib/messaging';

/**
 * Web-app bridge (SPEC §8, NFR-12/14). Runs only on the official site. The page talks to it with
 * window.postMessage; every message is origin- AND path-checked and limited to a documented command set.
 * Works on Firefox as well as Chromium (no externally_connectable needed).
 */
export default defineContentScript({
  matches: ['https://screamman-ssh.github.io/TouchTheGrass/*'],
  runAt: 'document_start',
  main(ctx) {
    if (!isOfficialPage(location.origin, location.pathname)) return;
    const version = browser.runtime.getManifest().version;

    const reply = (r: Omit<BridgeResponse, 'source' | 'v'>) =>
      window.postMessage({ source: BRIDGE_SOURCE_EXT, v: BRIDGE_VERSION, version, ...r }, location.origin);

    const onMessage = async (e: MessageEvent) => {
      if (e.source !== window) return;
      if (!isOfficialPage(e.origin, location.pathname)) return;
      if (!isBridgeRequest(e.data)) return;
      const { id, body } = e.data;
      try {
        if (body.cmd === 'hello') reply({ id, ok: true });
        else if (body.cmd === 'getSnapshot') reply({ id, ok: true, snapshot: await getState() });
        else if (body.cmd === 'action') reply({ id, ok: true, snapshot: await dispatch(body.action) });
      } catch (err) {
        reply({ id, ok: false, error: String(err) });
      }
    };
    window.addEventListener('message', onMessage);
    // Push fresh snapshots to the page when storage changes (another tab, the popup, the alarm…).
    let pending = false;
    const off = onStateChange(() => {
      if (pending) return;
      pending = true;
      setTimeout(async () => {
        pending = false;
        try {
          reply({ id: null, ok: true, snapshot: await getState() });
        } catch {
          /* context invalidated */
        }
      }, 250);
    });
    // Announce presence so the page can stop waiting.
    reply({ id: null, ok: true });
    ctx.onInvalidated(() => {
      window.removeEventListener('message', onMessage);
      off();
    });
  },
});
