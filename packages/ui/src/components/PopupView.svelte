<script lang="ts">
  import {
    GROWTH_MODES,
    MAX_SEEDS,
    MINUTE,
    REMINDER_INTERVALS,
    coverage,
    coverageWord,
    dayKey,
    formatScrollDistance,
    minutesToFullCover,
    todayScrollPx,
    TOOL_SIZES,
    totalSeeds,
    type Action,
    type GrowthMode,
    type Tool,
    type ToolSize,
    type Translate,
    type TtgState,
  } from '@ttg/core';
  import Spr from './Spr.svelte';
  import Grass from './Grass.svelte';
  import Toggle from './Toggle.svelte';
  import GrowthSpeedPicker from './GrowthSpeedPicker.svelte';
  import { fmtMinutes } from '../format';

  interface Props {
    state: TtgState;
    t: Translate;
    dispatch: (a: Action) => void;
    /** Hostname of the active tab, or null when the overlay cannot run there. */
    host: string | null;
    siteExcluded: boolean;
    onOpen: (page: 'stats' | 'settings') => void;
    websiteHref: string;
  }
  let { state, t, dispatch, host, siteExcluded, onOpen, websiteHref }: Props = $props();

  const cov = $derived(coverage(state.grassState.columns));
  const pct = $derived(Math.round(cov * 100));
  const fullIn = $derived(
    Math.ceil(minutesToFullCover(state.grassState.columns, state.settings.growthMinutesToFull)),
  );
  const today = $derived(state.statsDaily[dayKey(Date.now())]?.browserMinutes ?? 0);
  const todayKey = $derived(dayKey(Date.now()));
  const scrollToday = $derived(todayScrollPx(state.statsDaily, todayKey));
  const scrollTotal = $derived(state.meta.scrollPxTotal ?? 0);
  const seeds = $derived(totalSeeds(state.garden));
  const nextRem = $derived(
    Math.max(0, Math.ceil(state.settings.reminderMinutes - state.meta.reminderOpenMs / MINUTE)),
  );
  const tools: {
    id: Tool;
    spr: string;
    key: 'tool.off' | 'tool.scissors' | 'tool.hand' | 'tool.canShort';
  }[] = [
    { id: 'off', spr: 'arrow', key: 'tool.off' },
    { id: 'scissors', spr: 'scissors', key: 'tool.scissors' },
    { id: 'hand', spr: 'hand', key: 'tool.hand' },
    { id: 'can', spr: 'can', key: 'tool.canShort' },
  ];
  const toolSizeKeys: Record<
    ToolSize,
    'toolSize.small' | 'toolSize.medium' | 'toolSize.large' | 'toolSize.xl'
  > = {
    small: 'toolSize.small',
    medium: 'toolSize.medium',
    large: 'toolSize.large',
    xl: 'toolSize.xl',
  };
  const enabled = $derived(state.settings.extensionEnabled);
  const setEnabled = (on: boolean) => dispatch({ type: 'updateSettings', patch: { extensionEnabled: on } });
  const modeKeys: Record<GrowthMode, 'pop.modeScreen' | 'pop.modeScroll' | 'pop.modePaused'> = {
    screentime: 'pop.modeScreen',
    scrolling: 'pop.modeScroll',
    paused: 'pop.modePaused',
  };
  const eta = $derived(
    state.settings.growthMode === 'scrolling'
      ? t('pop.growScroll')
      : state.settings.growthMode === 'paused'
        ? t('pop.growPaused')
        : fullIn > 0
          ? t('pop.fullIn', { n: fullIn })
          : t('pop.fullNow'),
  );
</script>

<div class="popup" class:is-disabled={!enabled} lang={state.settings.locale}>
  <div class="top">
    <Spr name="tuft" ui scale={2} />
    <span class="brand">Touch The Grass</span>
    <button
      type="button"
      class="icon-btn power"
      class:is-off={!enabled}
      aria-label={enabled ? t('pop.disable') : t('pop.enable')}
      title={enabled ? t('pop.disable') : t('pop.enable')}
      aria-pressed={enabled}
      onclick={() => setEnabled(!enabled)}
    >
      <span class="pwr" aria-hidden="true"></span>
    </button>
    <button
      type="button"
      class="icon-btn"
      aria-label={t('pop.settings')}
      title={t('pop.settings')}
      onclick={() => onOpen('settings')}
    >
      <Spr name="gear" ui scale={2} />
    </button>
  </div>

  {#if !enabled}
    <div class="disabled-card">
      <h2>{t('pop.disabledTitle')}</h2>
      <p>{t('pop.disabledBody')}</p>
      <div class="row-t" style="padding:0;margin-top:10px">
        <span class="l">{t('pop.enable')}</span>
        <Toggle
          on={false}
          label={t('pop.enable')}
          onText={t('on')}
          offText={t('off')}
          onchange={(on) => setEnabled(on)}
        />
      </div>
    </div>
  {:else}
    <div
      class="glass"
      class:off={!state.settings.overlayEnabled}
      role="img"
      aria-label="{t('pop.grass')} {pct}% · {t(`cov.${coverageWord(cov)}`)}"
    >
      <Grass
        columns={state.grassState.columns}
        seed={state.grassState.seed ?? 21}
        ecology={state.grassState.ecology}
        fade={0.35}
        flowerEvery={14}
        bees={1}
        wind={state.settings.wind}
      />
      <div class="big">{pct}%</div>
      <div class="lvl">{t(`cov.${coverageWord(cov)}`)}</div>
    </div>
    <div class="meter" style="height:14px;margin-top:10px"><i style="width:{pct}%"></i></div>
    <div class="xs muted" style="font-weight:700;margin:0 3px">
      {eta}
    </div>

    <div class="sec"><span>{t('pop.growthMode')}</span></div>
    <div class="seg" role="group" aria-label={t('pop.growthMode')}>
      {#each GROWTH_MODES as mode}
        <button
          type="button"
          class:on={state.settings.growthMode === mode}
          aria-pressed={state.settings.growthMode === mode}
          onclick={() => dispatch({ type: 'updateSettings', patch: { growthMode: mode } })}
        >
          {t(modeKeys[mode])}
        </button>
      {/each}
    </div>
    {#if state.settings.growthMode === 'scrolling'}
      <div class="sec"><span>{t('pop.growthSpeed')}</span></div>
      <GrowthSpeedPicker
        speed={state.settings.scrollGrowthSpeed}
        customMeters={state.settings.scrollMetersToFull}
        {t}
        onChange={(patch) => dispatch({ type: 'updateSettings', patch })}
      />
    {/if}

    <div class="summary xs">
      <span>{t('pop.today')} <b>{fmtMinutes(today)}</b></span>
      <span>{t('pop.seeds')} <b>{seeds}</b> {t('pop.of', { n: MAX_SEEDS })}</span>
      <span>{t('pop.scrollToday')} <b>{formatScrollDistance(scrollToday, state.settings.locale)}</b></span>
      <span>{t('pop.scrollTotal')} <b>{formatScrollDistance(scrollTotal, state.settings.locale)}</b></span>
    </div>

    <div class="sec"><span>{t('pop.reminder')}</span></div>
    <div class="seg" role="group" aria-label={t('pop.reminder')}>
      <button
        type="button"
        class:on={!state.settings.reminderEnabled}
        aria-pressed={!state.settings.reminderEnabled}
        onclick={() => dispatch({ type: 'updateSettings', patch: { reminderEnabled: false } })}
      >
        {t('tool.off')}
      </button>
      {#each REMINDER_INTERVALS as m}
        <button
          type="button"
          class:on={state.settings.reminderEnabled && state.settings.reminderMinutes === m}
          aria-pressed={state.settings.reminderEnabled && state.settings.reminderMinutes === m}
          onclick={() =>
            dispatch({ type: 'updateSettings', patch: { reminderEnabled: true, reminderMinutes: m } })}
        >
          {m}
        </button>
      {/each}
    </div>
    <div class="remline" class:due={state.meta.reminderDue}>
      <span class="sq"></span>
      {#if !state.settings.reminderEnabled}{t('pop.remOff')}{:else if state.meta.reminderDue}{t(
          'pop.remDue',
        )}{:else}{t('pop.next', { n: nextRem })}{/if}
    </div>

    <div class="sec"><span>{t('pop.tool')}</span></div>
    <div class="seg" role="group" aria-label={t('pop.tool')}>
      {#each tools as tool}
        <button
          type="button"
          class:on={state.meta.tool === tool.id}
          aria-pressed={state.meta.tool === tool.id}
          onclick={() => dispatch({ type: 'setTool', tool: tool.id })}
        >
          <Spr name={tool.spr} scale={1} size={tool.spr === 'arrow' ? undefined : 16} />{t(tool.key)}
        </button>
      {/each}
    </div>
    <div class="sec"><span>{t('pop.toolSize')}</span></div>
    <div class="seg" role="group" aria-label={t('pop.toolSize')}>
      {#each TOOL_SIZES as size}
        <button
          type="button"
          class:on={state.settings.toolSize === size}
          aria-pressed={state.settings.toolSize === size}
          onclick={() => dispatch({ type: 'updateSettings', patch: { toolSize: size } })}
          >{t(toolSizeKeys[size])}</button
        >
      {/each}
    </div>

    <div class="row-t overlay-row">
      <span class="l">{t('pop.overlay')}</span>
      <Toggle
        on={state.settings.overlayEnabled}
        label={t('pop.overlay')}
        onText={t('on')}
        offText={t('off')}
        onchange={(on) => dispatch({ type: 'updateSettings', patch: { overlayEnabled: on } })}
      />
    </div>
    <div class="row-t" style="margin-top:6px">
      <span class="l">{t('pop.site')}<small>{host ?? t('pop.siteNone')}</small></span>
      {#if host}
        <Toggle
          on={!siteExcluded}
          label={t('pop.site')}
          onText={t('on')}
          offText={t('off')}
          onchange={(on) => dispatch({ type: 'setExcluded', host, excluded: !on })}
        />
      {/if}
    </div>
    <div class="cta">
      <button type="button" class="btn" onclick={() => onOpen('stats')}>
        <Spr name="chart" ui scale={2} />{t('pop.stats')}
      </button>
    </div>
  {/if}

  <div class="foot">
    <Spr name="shield" ui scale={1} />{t('privacy')}
    <a href={websiteHref} target="_blank" rel="noopener">{t('pop.website')}</a>
  </div>
</div>
