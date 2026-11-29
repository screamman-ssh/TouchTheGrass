<script lang="ts">
  import {
    SCROLL_GROWTH_SPEEDS,
    metersToFullFor,
    sanitizeScrollMetersToFull,
    type ScrollGrowthSpeed,
    type Translate,
  } from '@ttg/core';

  interface Props {
    speed: ScrollGrowthSpeed;
    customMeters: number;
    t: Translate;
    onChange: (patch: { scrollGrowthSpeed?: ScrollGrowthSpeed; scrollMetersToFull?: number }) => void;
  }
  let { speed, customMeters, t, onChange }: Props = $props();

  const speedKeys: Record<
    ScrollGrowthSpeed,
    'pop.speedSlow' | 'pop.speedNormal' | 'pop.speedFast' | 'pop.speedCustom'
  > = {
    slow: 'pop.speedSlow',
    normal: 'pop.speedNormal',
    fast: 'pop.speedFast',
    custom: 'pop.speedCustom',
  };
  const metres = $derived(metersToFullFor(speed, customMeters));
  let draft = $state('200');
  let focused = $state(false);

  $effect(() => {
    const next = String(metersToFullFor(speed, customMeters));
    if (!focused) draft = next;
  });

  function choose(next: ScrollGrowthSpeed) {
    if (next === speed) return;
    if (next === 'custom') {
      const seeded = metersToFullFor(speed, customMeters);
      draft = String(seeded);
      onChange({ scrollGrowthSpeed: 'custom', scrollMetersToFull: seeded });
      return;
    }
    onChange({ scrollGrowthSpeed: next });
  }

  function commit() {
    focused = false;
    const next = sanitizeScrollMetersToFull(draft, customMeters);
    draft = String(next);
    onChange({ scrollGrowthSpeed: 'custom', scrollMetersToFull: next });
  }
</script>

<div class="seg wrap speeds" role="group" aria-label={t('pop.growthSpeed')}>
  {#each SCROLL_GROWTH_SPEEDS as s}
    <button type="button" class:on={speed === s} aria-pressed={speed === s} onclick={() => choose(s)}>
      {t(speedKeys[s])}{#if s === 'normal'}<i class="rec">{t('pop.recommended')}</i>{/if}
    </button>
  {/each}
</div>
{#if speed === 'custom'}
  <label class="meters-row">
    <span class="k">{t('pop.customMeters')}</span>
    <span class="meters-input">
      <input
        class="input"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        spellcheck="false"
        aria-label={t('pop.customMeters')}
        bind:value={draft}
        onfocus={() => (focused = true)}
        onblur={commit}
        onkeydown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            (e.currentTarget as HTMLInputElement).blur();
          }
        }}
      />
      <span class="unit">{t('pop.customUnit')}</span>
    </span>
  </label>
{/if}
<div class="xs muted growth-speed-hint">{t('pop.growthSpeedHint', { n: metres })}</div>
