import { normalize, type TtgState } from '@ttg/core';

export const STORAGE_KEYS = ['settings', 'grassState', 'meadow', 'statsDaily', 'meta'] as const;
export const READ_KEYS = [...STORAGE_KEYS, 'garden'] as const;

export async function loadState(): Promise<TtgState> {
  const raw = await browser.storage.local.get<Record<string, unknown>>([...READ_KEYS]);
  const state = normalize(raw as Partial<TtgState>, Date.now(), browser.i18n.getUILanguage());
  if (!raw.meadow && raw.garden) {
    await saveState(state);
    await browser.storage.local.remove('garden');
  }
  return state;
}

// Write only the top-level keys that changed, so storage.onChanged stays small.
export async function saveState(next: TtgState, prev?: TtgState): Promise<void> {
  const patch: Record<string, unknown> = {};
  for (const k of STORAGE_KEYS) if (!prev || prev[k] !== next[k]) patch[k] = next[k];
  if (Object.keys(patch).length) await browser.storage.local.set(patch);
}

export function stateFromChanges(cur: TtgState, changes: Record<string, { newValue?: unknown }>): TtgState {
  const next = { ...cur } as Record<string, unknown>;
  for (const k of STORAGE_KEYS)
    if (k in changes && changes[k].newValue !== undefined) next[k] = changes[k].newValue;
  return normalize(next as Partial<TtgState>, Date.now());
}
