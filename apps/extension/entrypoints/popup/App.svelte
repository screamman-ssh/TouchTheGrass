<script lang="ts">
  import { onMount } from 'svelte';
  import { OFFICIAL_URL, isExcluded, normalizeHost, translator, type Action, type TtgState } from '@ttg/core';
  import { PopupView } from '@ttg/ui';
  import { dispatch as send, getState, onStateChange } from '@/lib/messaging';
  import { stateFromChanges } from '@/lib/store';

  let snap = $state<TtgState | null>(null);
  let host = $state<string | null>(null);
  const t = $derived(translator(snap?.settings.locale ?? 'en'));

  onMount(() => {
    getState().then((s) => (snap = s));
    browser.tabs
      .query({ active: true, currentWindow: true })
      .then(([tab]) => {
        const u = tab?.url ? new URL(tab.url) : null;
        host = u && /^https?:$/.test(u.protocol) ? normalizeHost(u.hostname) : null;
      })
      .catch(() => (host = null));
    return onStateChange((c) => {
      if (snap) snap = stateFromChanges(snap, c);
    });
  });

  $effect(() => {
    if (snap) document.documentElement.lang = snap.settings.locale;
  });

  async function dispatch(a: Action) {
    snap = await send(a);
  }
  function onOpen(page: 'garden' | 'stats' | 'settings') {
    void browser.tabs.create({ url: browser.runtime.getURL(`/options.html#${page}`) });
    window.close();
  }
</script>

{#if snap}
  <PopupView
    state={snap}
    {t}
    {dispatch}
    {host}
    siteExcluded={host ? isExcluded(snap.settings, host) : false}
    {onOpen}
    websiteHref={OFFICIAL_URL}
  />
{/if}

<style>
  :global(body) {
    width: 372px;
    margin: 0;
    background: var(--paper);
  }
</style>
