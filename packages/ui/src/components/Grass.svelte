<script lang="ts">
  import { onMount } from 'svelte';
  import type { MeadowEcology, WindSpeed } from '@ttg/core';
  import { createGrass, type GrassEngine, type OverlayPlot } from '@ttg/grass-engine';

  interface Props {
    columns?: number[];
    coverage?: number;
    seed?: number;
    ecology?: MeadowEcology;
    fade?: number;
    flowerEvery?: number;
    bees?: number;
    pointer?: 'window' | { x: number; y: number } | null;
    still?: boolean;
    wind?: WindSpeed;
    plots?: OverlayPlot[];
    label?: string;
  }
  let {
    columns,
    coverage = 0.5,
    seed = 11,
    ecology,
    fade = 0.35,
    flowerEvery = 24,
    bees = 1,
    pointer = null,
    still = false,
    wind = 'gentle' as WindSpeed,
    plots = [],
    label,
  }: Props = $props();

  let canvas: HTMLCanvasElement;
  let engine: GrassEngine | undefined;

  onMount(() => {
    engine = createGrass(canvas, {
      columns: columns ?? new Array(64).fill(coverage),
      seed,
      ecology,
      fade,
      flowerEvery,
      bees,
      pointer,
      still,
      windSpeed: wind,
      plots,
    });
    return () => engine?.destroy();
  });

  $effect(() => {
    const c = columns ?? new Array(64).fill(coverage);
    engine?.setColumns(c);
  });
  $effect(() => {
    engine?.setEcology(ecology);
  });
  $effect(() => {
    engine?.setWind(wind);
  });
</script>

<canvas
  bind:this={canvas}
  role={label ? 'img' : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : 'true'}
></canvas>
