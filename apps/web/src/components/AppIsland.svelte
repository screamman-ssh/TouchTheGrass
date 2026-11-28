<script lang="ts">
  import { onMount } from 'svelte';
  import {
    BRIDGE_ACTIONS,
    translator,
    type Action,
    type BridgeAction,
    type Locale,
    type TtgState,
  } from '@ttg/core';
  import { GardenView, NeedExtension, SettingsView, StatsView } from '@ttg/ui';
  import { getSnapshot, send, subscribe } from '../lib/bridge';
  import { getLocale, onLocale, setLocale } from '../lib/locale';

  let { page, installHref }: { page: 'garden' | 'stats' | 'settings'; installHref: string } = $props();

  let snap = $state<TtgState | null>(null);
  let loading = $state(true);
  let locale = $state<Locale>(getLocale());
  const t = $derived(translator(locale));

  onMount(() => {
    const offLocale = onLocale((l) => (locale = l));
    const off = subscribe((s) => (snap = s));
    getSnapshot().then((s) => {
      snap = s;
      loading = false;
    });
    return () => {
      off();
      offLocale();
    };
  });

  async function dispatch(a: Action) {
    if (!(BRIDGE_ACTIONS as string[]).includes(a.type)) return;
    const next = await send(a as BridgeAction);
    if (next) {
      snap = next;
      if (a.type === 'updateSettings' && a.patch.locale) setLocale(a.patch.locale);
    }
  }
</script>

{#if loading}
  <p class="muted" style="padding:40px 0">…</p>
{:else if !snap}
  <NeedExtension {t} {installHref} />
{:else if page === 'garden'}
  <GardenView state={snap} {t} {dispatch} />
{:else if page === 'stats'}
  <StatsView state={snap} {t} />
{:else}
  <SettingsView state={snap} {t} {dispatch} />
{/if}
