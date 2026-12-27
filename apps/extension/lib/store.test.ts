import { afterEach, describe, expect, it, vi } from 'vitest';
import { totalEggs } from '@ttg/core';
import { loadState } from './store';

describe('store legacy garden migration persistence', () => {
  afterEach(() => {
    delete (globalThis as Record<string, unknown>).browser;
  });

  it('persists migrated meadow to storage and removes legacy garden key', async () => {
    const data: Record<string, unknown> = {
      garden: {
        seeds: { poppy: 3, daisy: 2 },
        plots: [{ id: 0, species: 'poppy', stage: 'bloom', gone: false }],
      },
      settings: { locale: 'en', seedPick: 'choose' },
    };

    const set = vi.fn(async (patch: Record<string, unknown>) => {
      Object.assign(data, patch);
    });
    const remove = vi.fn(async (key: string | string[]) => {
      for (const k of Array.isArray(key) ? key : [key]) delete data[k];
    });
    const get = vi.fn(async (keys: string[]) => {
      const out: Record<string, unknown> = {};
      for (const k of keys) if (k in data) out[k] = data[k];
      return out;
    });

    (globalThis as Record<string, unknown>).browser = {
      storage: { local: { get, set, remove } },
      i18n: { getUILanguage: () => 'en' },
    };

    const migrated = await loadState();
    expect(totalEggs(migrated.meadow)).toBe(6);
    expect(migrated.settings.eggPick).toBe('choose');
    expect(set).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith('garden');
    expect(data.garden).toBeUndefined();
    expect(data.meadow).toEqual(migrated.meadow);

    // Second load reads persisted meadow without rewriting storage.
    set.mockClear();
    remove.mockClear();
    const reloaded = await loadState();
    expect(totalEggs(reloaded.meadow)).toBe(6);
    expect(set).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });
});
