import type { Action, RuntimeMessage, TtgState } from '@ttg/core';

export function getState(): Promise<TtgState> {
  return browser.runtime.sendMessage({ kind: 'ttg:getState' } satisfies RuntimeMessage);
}

export function dispatch(action: Action): Promise<TtgState> {
  return browser.runtime.sendMessage({ kind: 'ttg:action', action } satisfies RuntimeMessage);
}

export function onStateChange(cb: (changes: Record<string, { newValue?: unknown }>) => void): () => void {
  const fn = (changes: Record<string, { newValue?: unknown }>, area: string) => {
    if (area === 'local') cb(changes);
  };
  browser.storage.onChanged.addListener(fn);
  return () => browser.storage.onChanged.removeListener(fn);
}
