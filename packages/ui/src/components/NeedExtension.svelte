<script lang="ts">
  import type { Translate } from '@ttg/core';
  import Spr from './Spr.svelte';

  let { t, installHref }: { t: Translate; installHref: string } = $props();
</script>

<section class="need card pxb raised">
  <h2><Spr name="tuft" ui scale={3} /> {t('need.title')}</h2>
  <p>{t('need.body')}</p>
  <a class="btn" href={installHref}><Spr name="dl" ui scale={2} />{t('need.cta')}</a>
</section>
