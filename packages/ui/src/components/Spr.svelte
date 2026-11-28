<script lang="ts">
  import { toolSprite, uiSprite, spriteDataURL } from '@ttg/grass-engine';
  import type { FlowerKind } from '@ttg/core';

  interface Props {
    name: string;
    frame?: number;
    scale?: number;
    kind?: FlowerKind | null;
    /** UI icon / plant set instead of the tool set. */
    ui?: boolean;
    label?: string;
    style?: string;
  }
  let { name, frame = 0, scale = 3, kind = null, ui = false, label, style = '' }: Props = $props();

  const img = $derived.by(() => {
    if (typeof document === 'undefined') return null;
    const cv = ui ? uiSprite(name, { scale, kind }) : toolSprite(name, frame, { scale, kind });
    return { src: spriteDataURL(cv), w: cv.width, h: cv.height };
  });
</script>

{#if img}
  <img
    class="spr-img"
    src={img.src}
    width={img.w}
    height={img.h}
    alt={label ?? ''}
    aria-hidden={label ? undefined : 'true'}
    draggable="false"
    {style}
  />
{/if}
