import { defaultState, translator } from '@ttg/core';
import { parseHTML } from 'linkedom';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import SettingsView from './components/SettingsView.svelte';

describe.each(['en', 'th'] as const)('shared UI in %s', (locale) => {
  it('draws a pixel cross on the excluded site removal button', () => {
    const state = defaultState(Date.now(), locale);
    state.settings.excludedHosts = ['example.com'];
    const t = translator(locale);
    const { body } = render(SettingsView, { props: { state, t, dispatch: () => {} } });
    const { document } = parseHTML(body);
    const button = document.querySelector('.sites .icon-btn')!;
    expect(button.getAttribute('aria-label')).toBe(t('set.remove') + ' example.com');
    expect(button.textContent?.trim()).toBe('');
    expect(button.querySelector('.x-mark')?.getAttribute('aria-hidden')).toBe('true');
  });
});
