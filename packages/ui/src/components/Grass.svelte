<script lang="ts">
  import { onMount } from 'svelte';
  import { createGrass, type GrassEngine, type OverlayPlot } from '@ttg/grass-engine';

  interface Props {
    columns?: number[];
    coverage?: number;
    seed?: number;
    fade?: number;
    flowerEvery?: number;
    bees?: number;
    pointer?: 'window' | { x: number; y: number } | null;
    still?: boolean;
    plots?: OverlayPlot[];
    label?: string;
  }
  let {
    columns,
    coverage = 0.5,
    seed = 11,
    fade = 0.35,
    flowerEvery = 24,
    bees = 1,
    pointer = null,
    still = false,
    plots = [],
    label,
  }: Props = $props();

  let canvas: HTMLCanvasElement;
  let engine: GrassEngine | undefined;

  onMount(() => {
    engine = createGrass(canvas, {
      columns: columns ?? new Array(64).fill(coverage),
      seed,
      fade,
      flowerEvery,
      bees,
      pointer,
      still,
      plots,
    });
    return () => engine?.destroy();
  });

  $effect(() => {
    const c = columns ?? new Array(64).fill(coverage);
    engine?.setColumns(c);
  });
</script>

<canvas
  bind:this={canvas}
  role={label ? 'img' : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : 'true'}
></canvas>
