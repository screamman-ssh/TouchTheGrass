/**
 * Page side of the extension bridge (SPEC §8). The TouchTheGrass extension injects a content script on
 * https://screamman-ssh.github.io/TouchTheGrass/* that answers these window.postMessage requests.
 * No extension → no data: the page never invents or stores personal data.
 */
import {
  BRIDGE_SOURCE_EXT,
  BRIDGE_SOURCE_PAGE,
  BRIDGE_VERSION,
  type BridgeAction,
  type BridgeCommand,
  type BridgeResponse,
  type TtgState,
} from '@ttg/core';

type Listener = (s: TtgState) => void;
const listeners = new Set<Listener>();
const waiting = new Map<string, (r: BridgeResponse) => void>();
let present = false;
let seq = 0;

function isResponse(x: unknown): x is BridgeResponse {
  return (
    !!x &&
    typeof x === 'object' &&
    (x as BridgeResponse).source === BRIDGE_SOURCE_EXT &&
    (x as BridgeResponse).v === BRIDGE_VERSION
  );
}

if (typeof window !== 'undefined') {
  window.addEventListener('message', (e) => {
    if (e.source !== window || e.origin !== location.origin || !isResponse(e.data)) return;
    present = true;
    const r = e.data;
    if (r.id && waiting.has(r.id)) {
      waiting.get(r.id)!(r);
      waiting.delete(r.id);
    }
    if (r.snapshot) listeners.forEach((l) => l(r.snapshot!));
  });
}

function request(body: BridgeCommand, timeout = 1500): Promise<BridgeResponse | null> {
  const id = `p${++seq}-${Math.random().toString(36).slice(2, 8)}`;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      waiting.delete(id);
      resolve(null);
    }, timeout);
    waiting.set(id, (r) => {
      clearTimeout(timer);
      resolve(r);
    });
    window.postMessage({ source: BRIDGE_SOURCE_PAGE, v: BRIDGE_VERSION, id, body }, location.origin);
  });
}

/** Resolve with the snapshot, or null when the extension is not installed / not reachable. */
export async function getSnapshot(): Promise<TtgState | null> {
  const r = await request({ cmd: 'getSnapshot' });
  return r?.ok && r.snapshot ? r.snapshot : null;
}

export async function send(action: BridgeAction): Promise<TtgState | null> {
  const r = await request({ cmd: 'action', action }, 4000);
  return r?.ok && r.snapshot ? r.snapshot : null;
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export const extensionPresent = () => present;
