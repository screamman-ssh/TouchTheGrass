<script lang="ts">
  import { onMount } from 'svelte';
  import uPlot from 'uplot';
  import 'uplot/dist/uPlot.min.css';
  import { dayKey, series, streak, type Translate, type TtgState } from '@ttg/core';
  import Spr from './Spr.svelte';
  import { fmtMinutes } from '../format';

  let { state, t }: { state: TtgState; t: Translate } = $props();

  const todayKey = $derived(dayKey(Date.now()));
  const days = $derived(series(state.statsDaily, todayKey, 14));
  const today = $derived(days[days.length - 1]);
  const week = $derived(days.slice(-7));
  const weekMinutes = $derived(week.reduce((s, d) => s + d.browserMinutes, 0));
  const totals = $derived(
    Object.values(state.statsDaily).reduce(
      (a, d) => ({
        breaks: a.breaks + d.breaks,
        eggs: a.eggs + d.eggsEarned,
        mow: a.mow + d.mowSeconds,
        pulls: a.pulls + d.pullCount,
      }),
      { breaks: 0, eggs: 0, mow: 0, pulls: 0 },
    ),
  );
  const run = $derived(streak(state.statsDaily, todayKey));

  let el: HTMLDivElement;
  let plot: uPlot | undefined;
  const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#000';

  function data(): uPlot.AlignedData {
    return [days.map((_, i) => i), days.map((d) => Math.round(d.browserMinutes)), days.map((d) => d.breaks)];
  }

  onMount(() => {
    const labels = () => days.map((d) => d.date.slice(5).replace('-', '/'));
    const opts: uPlot.Options = {
      width: Math.max(300, el.clientWidth),
      height: 220,
      cursor: { points: { size: 8 }, drag: { x: false, y: false } },
      legend: { show: true, live: false },
      scales: {
        x: { time: false },
        y: { range: (_u, _min, max) => [0, Math.max(30, max * 1.15)] },
        b: { range: (_u, _min, max) => [0, Math.max(4, max + 1)] },
      },
      axes: [
        {
          stroke: css('--ink-2'),
          grid: { stroke: css('--paper-3'), width: 1 },
          values: (_u, splits) => splits.map((i) => labels()[i] ?? ''),
          font: '700 11px Nunito, Sarabun, sans-serif',
        },
        {
          stroke: css('--ink-2'),
          grid: { stroke: css('--paper-3'), width: 1 },
          font: '700 11px Nunito, Sarabun, sans-serif',
          label: t('min'),
        },
        {
          scale: 'b',
          side: 1,
          stroke: css('--ink-3'),
          grid: { show: false },
          font: '700 11px Nunito, Sarabun, sans-serif',
        },
      ],
      series: [
        {},
        {
          label: t('stats.minutes'),
          stroke: css('--moss-700'),
          fill: css('--moss-400'),
          width: 2,
          paths: uPlot.paths.bars!({ size: [0.6, 40] }),
          points: { show: false },
        },
        {
          label: t('stats.breaksChart'),
          scale: 'b',
          stroke: css('--sun-dark'),
          width: 3,
          points: { show: true, size: 8, fill: css('--sun'), stroke: css('--ink') },
        },
      ],
    };
    plot = new uPlot(opts, data(), el);
    const ro = new ResizeObserver(() => plot?.setSize({ width: Math.max(300, el.clientWidth), height: 220 }));
    ro.observe(el);
    return () => {
      ro.disconnect();
      plot?.destroy();
    };
  });

  $effect(() => {
    const d = data();
    plot?.setData(d);
  });
</script>

<div class="bar">
  <h1>{t('stats.title')}</h1>
  <span class="sp"></span>
  <span class="sub">{t('stats.local')}</span>
</div>

<div class="metrics">
  <div class="m pxb">
    <span class="k"><Spr name="clock" ui scale={1} />{t('stats.today')}</span>
    <span class="v">{fmtMinutes(today.browserMinutes)}</span>
    <span class="d">{t('stats.week')}: {fmtMinutes(weekMinutes)}</span>
  </div>
  <div class="m pxb">
    <span class="k"><Spr name="scissors" size={16} />{t('stats.breaks')}</span>
    <span class="v">{today.breaks}</span>
    <span class="d">{t('stats.week')}: {week.reduce((s, d) => s + d.breaks, 0)}</span>
  </div>
  <div class="m pxb">
    <span class="k"><Spr name="leaf" ui scale={1} />{t('stats.streak')}</span>
    <span class="v">{run}</span>
    <span class="d">&nbsp;</span>
  </div>
  <div class="m pxb">
    <span class="k"><Spr animal="frog" frame="egg" scale={4} />{t('stats.eggs')}</span>
    <span class="v">{totals.eggs}</span>
    <span class="d">{t('stats.week')}: {week.reduce((s, d) => s + d.eggsEarned, 0)}</span>
  </div>
</div>

<section class="chartcard pxb">
  <h2>{t('stats.chart')}</h2>
  <div class="chart" bind:this={el}></div>
</section>

<div class="care-grid">
  <div class="c">
    <Spr name="scissors" scale={1} /><span><b>{fmtMinutes(totals.mow / 60)}</b>{t('stats.cut')}</span>
  </div>
  <div class="c"><Spr name="hand" scale={1} /><span><b>{totals.pulls}</b>{t('stats.pulled')}</span></div>
  <div class="c"><Spr name="tuft" ui scale={2} /><span><b>{totals.breaks}</b>{t('stats.breaks')}</span></div>
</div>
