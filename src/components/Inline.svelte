<script lang="ts">
  import { parse } from '../lib/markup';
  let { text }: { text: string } = $props();
  const spans = $derived(parse(text));
</script>
{#each spans as s}{#if s.k === 'text'}{s.v}{:else if s.k === 'b'}<b>{s.v}</b>{:else if s.k === 'i'}<i>{s.v}</i>{:else if s.k === 'code'}<code>{s.v}</code>{:else}<span class={s.k === 'dim' ? 'k' : s.k}>{s.v}</span>{/if}{/each}
