<script lang="ts">
  import {
    FLOWER_KINDS,
    dayKey,
    hoursToNextStage,
    kindKey,
    plotStatus,
    totalSeeds,
    type Action,
    type FlowerKind,
    type Translate,
    type TtgState,
  } from '@ttg/core';
  import Spr from './Spr.svelte';

  let {
    state: data,
    t,
    dispatch,
  }: { state: TtgState; t: Translate; dispatch: (a: Action) => void } = $props();

  const today = $derived(dayKey(Date.now()));
  const rows = $derived(data.garden.plots.map((p) => ({ p, status: plotStatus(p, today) })));
  const thirsty = $derived(rows.filter((r) => r.status === 'thirsty' || r.status === 'wilted').length);
  const free = $derived(rows.filter((r) => r.status === 'empty' || r.status === 'lost').length);
  const seeds = $derived(totalSeeds(data.garden));
  let picking = $state<number | null>(null);
  let watering = $state<number | null>(null);

  function waterPlot(id: number) {
    watering = id;
    dispatch({ type: 'water', plotId: id });
    setTimeout(() => (watering = null), 1200);
  }
  function plantKind(id: number, kind: FlowerKind) {
    dispatch({ type: 'plant', plotId: id, kind });
    picking = null;
  }
</script>

<div class="bar">
  <h1>{t('garden.title')}</h1>
  <span class="sub">{t('garden.sum', { n: rows.length, t: thirsty, f: free })}</span>
  <span class="sp"></span>
  <span class="seedbox pxb"><Spr name="seed" ui scale={3} />{seeds} <small>{t('garden.seeds')}</small></span>
  <button type="button" class="btn sun" disabled={!thirsty} onclick={() => dispatch({ type: 'waterAll' })}>
    <Spr name="can" scale={2} />{t('garden.waterAll', { n: thirsty })}
  </button>
</div>

<div class="plots">
  {#each rows as { p, status }, i}
    {@const isEmpty = status === 'empty' || status === 'lost'}
    <article
      class="plot pxb"
      class:empty={isEmpty}
      class:wilt={status === 'wilted'}
      class:watering={watering === p.id}
      aria-label={t('garden.plot', { n: i + 1 })}
    >
      <div class="pot">
        {#if status === 'thirsty' || status === 'wilted'}
          <span class="thirst"><Spr name="drop" ui scale={2} label={t('garden.thirsty')} /></span>
        {/if}
        {#if !isEmpty && p.species}
          <Spr name={status === 'wilted' ? 'plant-wilt' : `plant-${p.stage}`} ui scale={5} kind={p.species} />
        {/if}
      </div>
      <div class="body">
        <span class="no">{t('garden.plot', { n: i + 1 })}</span>
        <span class="nm">{isEmpty || !p.species ? t('garden.empty') : t(kindKey(p.species))}</span>
        <span class="st">
          {#if status === 'empty'}{t('garden.emptyNew')}
          {:else if status === 'lost'}{t('garden.lost')}
          {:else if status === 'wilted'}{t('garden.wiltedNote')}
          {:else if p.stage === 'bloom'}{t('garden.inBloom')}
          {:else if p.stage === 'seed'}{t('garden.seedStage', { n: Math.ceil(hoursToNextStage(p) ?? 0) })}
          {:else}{t('garden.sproutStage', { n: Math.ceil(hoursToNextStage(p) ?? 0) })}{/if}
        </span>
        {#if !isEmpty}
          <div class="chips">
            {#if status === 'watered'}<span class="chip">✓ {t('garden.watered')}</span>
            {:else if status === 'thirsty'}<span class="chip sky">💧 {t('garden.thirsty')}</span>
            {:else}<span class="chip wilt">{t('garden.wilted')}</span>{/if}
          </div>
        {/if}
        <div class="act">
          {#if status === 'thirsty'}
            <button type="button" class="btn sm secondary" onclick={() => waterPlot(p.id)}>
              <Spr name="can" scale={1} />{t('garden.water')}
            </button>
          {:else if status === 'wilted'}
            <button type="button" class="btn sm sun" onclick={() => waterPlot(p.id)}>
              <Spr name="can" scale={1} />{t('garden.save')}
            </button>
          {:else if isEmpty}
            {#if picking === p.id}
              <div style="width:100%">
                <div class="xs" style="font-weight:800">{seeds ? t('garden.pick') : t('garden.noSeeds')}</div>
                <div class="picker">
                  {#each FLOWER_KINDS as k}
                    <button
                      type="button"
                      disabled={!data.garden.seeds[k]}
                      title="{t(kindKey(k))} ×{data.garden.seeds[k] ?? 0}"
                      aria-label="{t(kindKey(k))} ×{data.garden.seeds[k] ?? 0}"
                      onclick={() => plantKind(p.id, k)}
                    >
                      <Spr name="seed" scale={2} kind={k} /><br />×{data.garden.seeds[k] ?? 0}
                    </button>
                  {/each}
                  <button type="button" onclick={() => (picking = null)}>{t('garden.cancel')}</button>
                </div>
              </div>
            {:else}
              <button type="button" class="btn sm" onclick={() => (picking = p.id)}>
                <Spr name="seed" scale={1} kind="poppy" />{t('garden.plantSeed')}
              </button>
            {/if}
          {/if}
        </div>
      </div>
    </article>
  {/each}
</div>

<div class="legend">
  <span class="it"><Spr name="plant-seed" ui scale={2} kind="marigold" />{t('stage.seed')}</span>
  <span class="arrow">→</span>
  <span class="it"><Spr name="plant-sprout" ui scale={2} />{t('stage.sprout')}</span>
  <span class="arrow">→</span>
  <span class="it"><Spr name="plant-bloom" ui scale={2} kind="poppy" />{t('stage.bloom')}</span>
  <span style="flex:1;min-width:240px">{t('garden.legend')}</span>
</div>
