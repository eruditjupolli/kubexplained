<script lang="ts">
  import Inline from './Inline.svelte';
  import type { TermTab } from '../lib/types';

  let { who, tabs, tab, onclose }: { who: string; tabs: Record<string, TermTab>; tab?: string; onclose?: () => void } = $props();
  const names = $derived(Object.keys(tabs));
  let picked: string | undefined = $state();
  const cur = $derived(picked && tabs[picked] ? picked : (tab ?? names[0]));
  const t = $derived(tabs[cur]);
</script>

<div class="term">
  <div class="bar"><span class="dots"><i></i><i></i><i></i></span><span class="who">{who}</span>{#if onclose}<button class="x" aria-label="Close terminal" onclick={onclose}>×</button>{/if}</div>
  {#if names.length > 1}
    <div class="tabs" role="tablist">
      {#each names as n}
        <button role="tab" aria-selected={n === cur} class={['tab', { active: n === cur }]} onclick={() => (picked = n)}>{n}</button>
      {/each}
    </div>
  {/if}
  <div class="body"><span class="pr">$</span><span class="cmd">{t[0]}</span><span class="out"><Inline text={t[1]} /></span></div>
</div>
