<script lang="ts">
  import Inline from './Inline.svelte';
  import Terminal from './Terminal.svelte';
  import type { Example } from '../lib/types';

  let { body, example }: { body: string[]; example?: Example } = $props();
</script>

<div class="article">
  {#each body as para}<p><Inline text={para} /></p>{/each}
  {#if example}
    <div class="ex-h">EXAMPLE</div>
    {#key example.who}<Terminal who={example.who} tab={example.tab} tabs={example.tabs} />{/key}
  {/if}
</div>
