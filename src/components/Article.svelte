<script lang="ts">
  import Inline from './Inline.svelte';
  import type { Tip } from '../lib/types';

  let { body, tips = [] }: { body: string[]; tips?: Tip[] } = $props();
  const LABEL = { tip: 'Tip', fun: 'Fun fact', simple: 'In plain words' } as const;
  const GLYPH = { tip: '✦', fun: '★', simple: '☺' } as const;
</script>

<div class="article">
  {#each body as para}<p><Inline text={para} /></p>{/each}
  {#each tips as t}
    <aside class="callout {t.kind}">
      <span class="c-ico" aria-hidden="true">{GLYPH[t.kind]}</span>
      <div><b class="c-h">{LABEL[t.kind]}</b><Inline text={t.text} /></div>
    </aside>
  {/each}
</div>
