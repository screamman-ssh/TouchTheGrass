import { OFFICIAL_ORIGIN, OFFICIAL_PATH } from './constants';
import type { Action } from './state';
import type { TtgState } from './types';

/** Runtime messages between extension pages / content scripts and the background worker. */
export type RuntimeMessage = { kind: 'ttg:getState' } | { kind: 'ttg:action'; action: Action };

/** Versioned window.postMessage protocol between the official web app and the bridge content script. */
export const BRIDGE_VERSION = 1;
export const BRIDGE_SOURCE_PAGE = 'ttg-web';
export const BRIDGE_SOURCE_EXT = 'ttg-ext';

export type BridgeCommand =
  { cmd: 'hello' } | { cmd: 'getSnapshot' } | { cmd: 'action'; action: BridgeAction };

/** The documented command set the web app may send. Anything else is rejected. */
export type BridgeAction = Extract<
  Action,
  { type: 'updateSettings' | 'water' | 'waterAll' | 'plant' | 'setExcluded' | 'claimReward' | 'reset' }
>;
export const BRIDGE_ACTIONS: BridgeAction['type'][] = [
  'updateSettings',
  'water',
  'waterAll',
  'plant',
  'setExcluded',
  'claimReward',
  'reset',
];

export interface BridgeRequest {
  source: typeof BRIDGE_SOURCE_PAGE;
  v: typeof BRIDGE_VERSION;
  id: string;
  body: BridgeCommand;
}

export interface BridgeResponse {
  source: typeof BRIDGE_SOURCE_EXT;
  v: typeof BRIDGE_VERSION;
  id: string | null;
  ok: boolean;
  snapshot?: TtgState;
  version?: string;
  error?: string;
}

/** NFR-14: origin AND path must match; other GitHub Pages projects share the origin. */
export function isOfficialPage(origin: string, pathname: string): boolean {
  return origin === OFFICIAL_ORIGIN && pathname.startsWith(OFFICIAL_PATH);
}

export function isBridgeRequest(x: unknown): x is BridgeRequest {
  if (!x || typeof x !== 'object') return false;
  const r = x as BridgeRequest;
  if (r.source !== BRIDGE_SOURCE_PAGE || r.v !== BRIDGE_VERSION || typeof r.id !== 'string') return false;
  const b = r.body as BridgeCommand | undefined;
  if (!b || typeof b !== 'object') return false;
  if (b.cmd === 'hello' || b.cmd === 'getSnapshot') return true;
  if (b.cmd === 'action') {
    return !!b.action && BRIDGE_ACTIONS.includes(b.action.type);
  }
  return false;
}
