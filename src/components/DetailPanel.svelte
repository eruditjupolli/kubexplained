<script lang="ts">
  import Article from './Article.svelte';
  import type { Detail, Intro } from '../lib/types';

  let { docs, intro, items, selected, noun, onselect }: {
    docs: { label: string; url: string };
    intro: Intro;
    items: Detail[]; selected: number | null; noun: string; onselect: (i: number | null) => void;
  } = $props();
  const n = $derived(items.length);
  const it = $derived(selected === null ? null : items[selected]);
</script>

<aside class="panel">
  <div class="p-body">
    {#if it}
      <div class="eyebrow">
        <span>{it.kicker.toUpperCase()} OF {n}</span>
        <button class="linkbtn" onclick={() => onselect(null)}>Overview</button>
      </div>
      <h2>{it.name ?? it.label}</h2>
      <div class="pair">
        {#each it.pair as [k, v]}<div><small>{k}</small><b>{v}</b></div>{/each}
      </div>
      <Article body={it.body} tips={it.tips} />
    {:else}
      <div class="eyebrow"><span>OVERVIEW</span><span class="tag">{n} {noun}</span></div>
      <h2>{intro.title}</h2>
      <Article body={intro.body} tips={intro.tips} />
    {/if}
    <div class="docs">Source: <a href={docs.url} target="_blank" rel="noopener noreferrer">{docs.label} ↗</a></div>
  </div>
  <div class="p-foot">
    <div class="nav">
      <button class="btn" aria-label="Previous" disabled={selected === null} onclick={() => onselect(selected === 0 ? null : (selected as number) - 1)}>←</button>
      <button class="btn cta" onclick={() => onselect(selected === null ? 0 : selected === n - 1 ? null : selected + 1)}>
        {selected === null ? `Start: ${items[0].label} →` : selected === n - 1 ? 'Back to overview ↺' : `Next: ${items[selected + 1].label} →`}
      </button>
    </div>
    <div class="hints"><kbd>←</kbd> <kbd>→</kbd> browse · <kbd>Esc</kbd> overview{#if noun === 'CONTROLLERS'} · <kbd>Space</kbd> pause{/if}</div>
  </div>
</aside>
