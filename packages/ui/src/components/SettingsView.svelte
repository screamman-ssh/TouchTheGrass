<script lang="ts">
  import {
    GROWTH_MODES,
    normalizeHost,
    REMINDER_INTERVALS,
    EGG_PICKS,
    TOOL_SIZES,
    WIND_SPEEDS,
    type Action,
    type Settings,
    type Translate,
    type TtgState,
    type ToolSize,
    type WindSpeed,
  } from '@ttg/core';
  import Spr from './Spr.svelte';
  import Grass from './Grass.svelte';
  import Toggle from './Toggle.svelte';
  import GrowthSpeedPicker from './GrowthSpeedPicker.svelte';

  let {
    state: data,
    t,
    dispatch,
  }: { state: TtgState; t: Translate; dispatch: (a: Action) => void } = $props();

  const s = $derived(data.settings);
  let newHost = $state('');
  let reduced = $state(
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const set = (patch: Partial<Settings>) => dispatch({ type: 'updateSettings', patch });
  const presets: [number, 'set.gentle' | 'set.normal' | 'set.fast'][] = [
    [60, 'set.gentle'],
    [40, 'set.normal'],
    [20, 'set.fast'],
  ];
  const windKeys: Record<WindSpeed, 'set.windOff' | 'set.windCalm' | 'set.windGentle' | 'set.windBreezy'> = {
    off: 'set.windOff',
    calm: 'set.windCalm',
    gentle: 'set.windGentle',
    breezy: 'set.windBreezy',
  };
  const toolSizeKeys: Record<
    ToolSize,
    'toolSize.small' | 'toolSize.medium' | 'toolSize.large' | 'toolSize.xl'
  > = {
    small: 'toolSize.small',
    medium: 'toolSize.medium',
    large: 'toolSize.large',
    xl: 'toolSize.xl',
  };
  const fill = (v: number, lo: number, hi: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  // knee-high ≈ 50% coverage
  const kneeMin = $derived(Math.round(s.growthMinutesToFull * 0.5));

  function addHost(e: SubmitEvent) {
    e.preventDefault();
    const h = normalizeHost(newHost);
    if (h) dispatch({ type: 'setExcluded', host: h, excluded: true });
    newHost = '';
  }
  function exportJson() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `touchthegrass-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function reset() {
    if (confirm(t('set.resetConfirm'))) dispatch({ type: 'reset' });
  }
</script>

<div class="bar">
  <h1>{t('set.title')}</h1>
  <span class="sp"></span>
  <span class="chip">✓ {t('set.saved')}</span>
</div>

<div class="cols">
  <div class="col">
    <section class="card pxb">
      <h2>{t('set.disable')}</h2>
      <div class="setrow">
        <span class="l">{t('set.disableHint')}</span>
        <Toggle
          on={s.extensionEnabled}
          label={t('set.disable')}
          onText={t('on')}
          offText={t('off')}
          onchange={(on) => set({ extensionEnabled: on })}
        />
      </div>
    </section>

    <section class="card pxb">
      <h2><Spr name="tuft" ui scale={2} />{t('set.show')}</h2>
      <div class="setrow">
        <span class="l">{t('set.showHint')}</span>
        <Toggle
          on={s.overlayEnabled}
          label={t('set.show')}
          onText={t('on')}
          offText={t('off')}
          onchange={(on) => set({ overlayEnabled: on })}
        />
      </div>
      <div class="setrow">
        <span class="l">{t('set.showDistanceHint')}</span>
        <Toggle
          on={s.showScrollDistance}
          label={t('set.showDistance')}
          onText={t('on')}
          offText={t('off')}
          onchange={(on) => set({ showScrollDistance: on })}
        />
      </div>
    </section>

    <section class="card pxb">
      <h2>{t('pop.toolSize')}</h2>
      <div class="setrow">
        <div class="seg" role="group" aria-label={t('pop.toolSize')}>
          {#each TOOL_SIZES as size}
            <button
              type="button"
              class:on={s.toolSize === size}
              aria-pressed={s.toolSize === size}
              onclick={() => set({ toolSize: size })}>{t(toolSizeKeys[size])}</button
            >
          {/each}
        </div>
      </div>
    </section>

    <section class="card pxb">
      <h2>{t('set.toolbox')}</h2>
      <p class="hint" style="margin-top:0">{t('set.toolboxHint')}</p>
      <div class="setrow">
        <button
          type="button"
          class="btn sm secondary"
          disabled={s.toolboxX === 0 && s.toolboxY === 0}
          onclick={() => set({ toolboxX: 0, toolboxY: 0 })}>{t('set.toolboxReset')}</button
        >
      </div>
    </section>

    <section class="card pxb">
      <h2><Spr name="tuft" ui scale={2} />{t('set.grow')}</h2>
      <div class="setrow">
        <span class="l">{t('set.growthMode')}</span>
        <div class="seg" role="group" aria-label={t('set.growthMode')}>
          {#each GROWTH_MODES as mode}
            <button
              type="button"
              class:on={s.growthMode === mode}
              aria-pressed={s.growthMode === mode}
              onclick={() => set({ growthMode: mode })}
              >{t(
                mode === 'screentime'
                  ? 'set.modeScreen'
                  : mode === 'scrolling'
                    ? 'set.modeScroll'
                    : 'set.modePaused',
              )}</button
            >
          {/each}
        </div>
      </div>
      <p class="hint">{t('set.growthModeHint')}</p>
      {#if s.growthMode === 'scrolling'}
        <div class="setrow" style="margin-bottom:6px">
          <span class="l">{t('set.growthSpeed')}</span>
        </div>
        <GrowthSpeedPicker
          speed={s.scrollGrowthSpeed}
          customMeters={s.scrollMetersToFull}
          {t}
          onChange={(patch) => set(patch)}
        />
        <p class="hint">{t('set.growthSpeedHint')}</p>
      {/if}
      {#if s.growthMode === 'screentime'}
        <div class="setrow">
          <label class="l" for="ttg-growth">{t('set.ttf')}</label>
          <span class="v">{s.growthMinutesToFull} {t('min')}</span>
        </div>
        <input
          id="ttg-growth"
          class="range"
          type="range"
          min="15"
          max="120"
          step="5"
          value={s.growthMinutesToFull}
          style="--fill:{fill(s.growthMinutesToFull, 15, 120)}"
          oninput={(e) => set({ growthMinutesToFull: +(e.currentTarget as HTMLInputElement).value })}
        />
        <div class="slider-scale"><span>15</span><span>40</span><span>120 {t('min')}</span></div>
        <div class="seg" role="group" aria-label={t('set.ttf')} style="margin-top:8px">
          {#each presets as [m, key]}
            <button
              type="button"
              class:on={s.growthMinutesToFull === m}
              aria-pressed={s.growthMinutesToFull === m}
              onclick={() => set({ growthMinutesToFull: m })}>{t(key)}</button
            >
          {/each}
        </div>
        <p class="hint">{t('set.growHint', { n: kneeMin })}</p>
      {/if}
      <div class="setrow" style="margin-top:12px">
        <span class="l">{t('set.wind')}</span>
        <div class="seg" role="group" aria-label={t('set.wind')}>
          {#each WIND_SPEEDS as w}
            <button
              type="button"
              class:on={s.wind === w}
              aria-pressed={s.wind === w}
              onclick={() => set({ wind: w })}>{t(windKeys[w])}</button
            >
          {/each}
        </div>
      </div>
      <p class="hint">{t('set.windHint')}</p>
      <div class="prev">
        <Grass
          coverage={0.5}
          seed={9}
          fade={0.2}
          flowerEvery={18}
          bees={0}
          wind={s.wind}
          still={s.wind === 'off' || reduced}
        />
      </div>
    </section>

    <section class="card pxb">
      <h2><Spr name="clock" ui scale={2} />{t('set.rem')}</h2>
      <div class="setrow">
        <span class="l">{t('set.rem1')}</span>
        <Toggle
          on={s.reminderEnabled}
          label={t('set.rem1')}
          onText={t('on')}
          offText={t('off')}
          onchange={(on) => set({ reminderEnabled: on })}
        />
      </div>
      <div class="setrow">
        <span class="l">{t('set.every')}</span>
        <div class="seg" role="group" aria-label={t('set.every')}>
          {#each REMINDER_INTERVALS as m}
            <button
              type="button"
              class:on={s.reminderMinutes === m}
              aria-pressed={s.reminderMinutes === m}
              disabled={!s.reminderEnabled}
              onclick={() => set({ reminderMinutes: m })}>{m}</button
            >
          {/each}
        </div>
      </div>
      <p class="hint">{t('set.remHint')}</p>
    </section>

    <section class="card pxb">
      <h2><Spr animal="frog" frame="egg" scale={4} />{t('set.eggPick')}</h2>
      <div class="setrow">
        <div class="seg" role="group" aria-label={t('set.eggPick')}>
          {#each EGG_PICKS as pick}
            <button
              type="button"
              class:on={s.eggPick === pick}
              aria-pressed={s.eggPick === pick}
              onclick={() => set({ eggPick: pick })}
              >{t(pick === 'random' ? 'set.eggPickRandom' : 'set.eggPickChoose')}</button
            >
          {/each}
        </div>
      </div>
      <p class="hint">{t('set.eggPickHint')}</p>
    </section>
  </div>

  <div class="col">
    <section class="card pxb">
      <h2>
        <Spr name="globeB" ui scale={1} />{t('set.sites')}
        <small class="xs muted">{t('set.excl', { n: s.excludedHosts.length })}</small>
      </h2>
      <p class="hint" style="margin-top:0">{t('set.sitesHint')}</p>
      <form class="addrow" onsubmit={addHost}>
        <input class="input" bind:value={newHost} placeholder={t('set.addPh')} aria-label={t('set.addPh')} />
        <button class="btn sm" type="submit">{t('set.add')}</button>
      </form>
      <ul class="sites">
        {#each s.excludedHosts as h}
          <li>
            <span>{h}</span>
            <button
              type="button"
              class="icon-btn"
              aria-label="{t('set.remove')} {h}"
              onclick={() => dispatch({ type: 'setExcluded', host: h, excluded: false })}
              ><span class="x-mark" aria-hidden="true"></span></button
            >
          </li>
        {/each}
      </ul>
    </section>

    <section class="card pxb">
      <h2>{t('set.lang')}</h2>
      <div class="setrow">
        <div class="seg" role="group" aria-label={t('set.lang')}>
          <button
            type="button"
            class:on={s.locale === 'en'}
            aria-pressed={s.locale === 'en'}
            onclick={() => set({ locale: 'en' })}>English</button
          >
          <button
            type="button"
            class:on={s.locale === 'th'}
            aria-pressed={s.locale === 'th'}
            lang="th"
            onclick={() => set({ locale: 'th' })}>ไทย</button
          >
        </div>
        <span class="hint" style="margin:0;max-width:250px">{t('set.langHint')}</span>
      </div>
      {#if reduced}<p class="hint">prefers-reduced-motion ✓</p>{/if}
    </section>

    <section class="card pxb">
      <h2><Spr name="shield" ui scale={2} />{t('set.privacy')}</h2>
      <p class="hint" style="margin-top:0">{t('set.privacyHint')}</p>
      <div class="setrow">
        <button type="button" class="btn sm secondary" onclick={exportJson}
          ><Spr name="dl" ui scale={1} />{t('set.export')}</button
        >
        <button type="button" class="btn sm danger" onclick={reset}>{t('set.reset')}</button>
      </div>
    </section>
  </div>
</div>
