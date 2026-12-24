<script lang="ts">
  import Inline from './Inline.svelte';
  import { resolve, W, H } from '../lib/layout';
  import type { Bubble } from '../lib/types';

  let { bubble }: { bubble: Bubble } = $props();
  const names = $derived(Object.keys(bubble.tabs));
  let picked: string | undefined = $state();
  const cur = $derived(picked && bubble.tabs[picked] ? picked : (bubble.tab ?? names[0]));
  const tab = $derived(bubble.tabs[cur]);

  const OFF = { top: [0, -44], bottom: [0, 44], left: [-64, 0], right: [64, 0] } as const;
  const TR = { top: 'translate(-50%,-100%)', bottom: 'translate(-50%,0)', left: 'translate(-100%,-50%)', right: 'translate(0,-50%)' } as const;
  const side = $derived(bubble.side ?? 'top');
  const pt = $derived(resolve(bubble.at));
  const x = $derived(((pt.x + OFF[side][0] + (bubble.dx ?? 0)) / W) * 100);
  const y = $derived(((pt.y + OFF[side][1] + (bubble.dy ?? 0)) / H) * 100);
</script>

<div class="bubble" style:left="{x}%" style:top="{y}%" style:transform={TR[side]} style:width={bubble.width ? `${bubble.width}cqw` : undefined}>
  <div class="bar"><span class="dots"><i></i><i></i><i></i></span><span class="who">{bubble.who}</span></div>
  {#if names.length > 1}
    <div class="tabs" role="tablist">
      {#each names as n}
        <button role="tab" aria-selected={n === cur} class={['tab', { active: n === cur }]} onclick={() => (picked = n)}>{n}</button>
      {/each}
    </div>
  {/if}
  <div class="body"><span class="pr">$</span><span class="cmd">{tab[0]}</span><span class="out"><Inline text={tab[1]} /></span></div>
</div>
