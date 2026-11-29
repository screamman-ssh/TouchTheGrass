import { normalize, type TtgState } from '@ttg/core';

export const STORAGE_KEYS = ['settings', 'grassState', 'garden', 'statsDaily', 'meta'] as const;
const KEYS = STORAGE_KEYS;

export async function loadState(): Promise<TtgState> {
  const raw = (await browser.storage.local.get([...KEYS])) as Partial<TtgState>;
  return normalize(raw, Date.now(), browser.i18n.getUILanguage());
}

/** Write only the top-level keys that changed, so storage.onChanged stays small. */
export async function saveState(next: TtgState, prev?: TtgState): Promise<void> {
  const patch: Record<string, unknown> = {};
  for (const k of KEYS) if (!prev || prev[k] !== next[k]) patch[k] = next[k];
  if (Object.keys(patch).length) await browser.storage.local.set(patch);
}

export function stateFromChanges(cur: TtgState, changes: Record<string, { newValue?: unknown }>): TtgState {
  const next = { ...cur } as Record<string, unknown>;
  for (const k of KEYS) if (k in changes && changes[k].newValue !== undefined) next[k] = changes[k].newValue;
  return normalize(next as Partial<TtgState>, Date.now());
}
