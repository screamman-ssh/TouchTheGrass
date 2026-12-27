import { defaultState, translator } from '@ttg/core';
import { parseHTML } from 'linkedom';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import PopupView from './components/PopupView.svelte';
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
  it('keeps tool size in the popup without the tool selection section', () => {
    const state = defaultState(Date.now(), locale);
    state.meta.tool = 'scissors';
    const t = translator(locale);
    const { body } = render(PopupView, {
      props: {
        state,
        t,
        dispatch: () => {},
        host: 'example.com',
        siteExcluded: false,
        onOpen: () => {},
        websiteHref: 'https://example.com',
      },
    });
    const { document } = parseHTML(body);
    const sections = [...document.querySelectorAll('.sec')].map((s) => s.textContent?.trim());
    expect(sections).toContain(t('pop.toolSize'));
    expect(sections).not.toContain(locale === 'en' ? 'Tool' : 'เครื่องมือ');
    expect(
      document.querySelector('[aria-label="' + t('pop.toolSize') + '"]')?.querySelectorAll('button').length,
    ).toBe(4);
    expect(document.body.textContent).not.toContain(t('tool.scissors'));
    expect(document.body.textContent).not.toContain(t('tool.hand'));
  });
});
