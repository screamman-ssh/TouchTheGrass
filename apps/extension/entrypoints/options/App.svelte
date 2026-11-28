<script lang="ts">
  import { onMount } from 'svelte';
  import { OFFICIAL_URL, translator, type Action, type TtgState } from '@ttg/core';
  import { GardenView, SettingsView, Spr, StatsView } from '@ttg/ui';
  import { dispatch as send, getState, onStateChange } from '@/lib/messaging';
  import { stateFromChanges } from '@/lib/store';

  type Page = 'garden' | 'stats' | 'settings';
  const pageFromHash = (): Page => {
    const h = location.hash.slice(1);
    return h === 'stats' || h === 'settings' ? h : 'garden';
  };
  let page = $state<Page>(pageFromHash());
  let snap = $state<TtgState | null>(null);
  const t = $derived(translator(snap?.settings.locale ?? 'en'));

  onMount(() => {
    getState().then((s) => (snap = s));
    const onHash = () => (page = pageFromHash());
    addEventListener('hashchange', onHash);
    const off = onStateChange((c) => {
      if (snap) snap = stateFromChanges(snap, c);
    });
    return () => {
      removeEventListener('hashchange', onHash);
      off();
    };
  });
  $effect(() => {
    if (snap) document.documentElement.lang = snap.settings.locale;
    document.title = `TouchTheGrass · ${t(`nav.${page}`)}`;
  });

  async function dispatch(a: Action) {
    snap = await send(a);
  }
</script>

<div class="page">
  <header class="app-header">
    <a class="brand" href={OFFICIAL_URL} target="_blank" rel="noopener"
      ><Spr name="tuft" ui scale={2} />TouchTheGrass</a
    >
    <nav>
      {#each ['garden', 'stats', 'settings'] as const as p}
        <a href="#{p}" aria-current={page === p ? 'page' : undefined}>{t(`nav.${p}`)}</a>
      {/each}
    </nav>
    <div class="grow"></div>
    <span class="sync"><span class="dot"></span>{t('privacy')}</span>
    {#if snap}
      <span class="lang pxb" style="--bd:var(--moss-900)">
        <button
          type="button"
          class:on={snap.settings.locale === 'en'}
          onclick={() => dispatch({ type: 'updateSettings', patch: { locale: 'en' } })}>EN</button
        >
        <button
          type="button"
          class:on={snap.settings.locale === 'th'}
          onclick={() => dispatch({ type: 'updateSettings', patch: { locale: 'th' } })}>ไทย</button
        >
      </span>
    {/if}
  </header>
  <main>
    {#if snap}
      {#if page === 'garden'}
        <GardenView state={snap} {t} {dispatch} />
      {:else if page === 'stats'}
        <StatsView state={snap} {t} />
      {:else}
        <SettingsView state={snap} {t} {dispatch} />
      {/if}
    {/if}
  </main>
</div>
