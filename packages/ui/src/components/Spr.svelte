<script lang="ts">
  import { animalSprite, spriteDataURL, toolSprite, uiSprite, type AnimalFrame } from '@ttg/grass-engine';
  import type { AnimalKind } from '@ttg/core';

  interface Props {
    name?: string;
    animal?: AnimalKind;
    frame?: number | AnimalFrame;
    scale?: number;
    size?: number;
    ui?: boolean;
    label?: string;
    style?: string;
  }
  let { name = '', animal, frame = 0, scale = 3, size, ui = false, label, style = '' }: Props = $props();

  const img = $derived.by(() => {
    if (typeof document === 'undefined') return null;
    const sc = size ? 1 : scale;
    const cv = animal
      ? animalSprite(animal, (typeof frame === 'string' ? frame : 'egg') as AnimalFrame, { scale: sc })
      : ui
        ? uiSprite(name, { scale: sc })
        : toolSprite(name, typeof frame === 'number' ? frame : 0, { scale: sc });
    return { src: spriteDataURL(cv), w: size ?? cv.width, h: size ?? cv.height };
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
