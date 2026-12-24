<script lang="ts">
  import Inline from './Inline.svelte';
  import type { ExplorerLesson } from '../lib/types';

  let { lesson, selected, onselect }: {
    lesson: ExplorerLesson; selected: number | null; onselect: (i: number | null) => void;
  } = $props();
  const n = $derived(lesson.items.length);
  const it = $derived(selected === null ? null : lesson.items[selected]);
</script>

<aside class="panel">
  <div class="p-body">
    {#if it}
      <div class="eyebrow">
        <span>{it.kicker.toUpperCase()} OF {n}</span>
        <button class="linkbtn" onclick={() => onselect(null)}>Overview</button>
      </div>
      <h2>{it.label}</h2>
      <p class="lead"><Inline text={it.summary} /></p>
      <div class="pair">
        <div><small>WATCHES</small><b>{it.watches}</b></div>
        <div><small>ACTS ON</small><b>{it.acts}</b></div>
      </div>
      <div class="key"><small>KEY IDEA</small><Inline text={it.key} /></div>
      <div class="facts-h">GOOD TO KNOW</div>
      <ul class="facts">{#each it.facts as f}<li><Inline text={f} /></li>{/each}</ul>
    {:else}
      <div class="eyebrow"><span>OVERVIEW</span><span class="tag">{n} CONTROLLERS</span></div>
      <h2>{lesson.intro.title}</h2>
      <p class="lead"><Inline text={lesson.intro.text} /></p>
      <div class="key"><small>KEY IDEA</small><Inline text={lesson.intro.key} /></div>
      <div class="facts-h">GOOD TO KNOW</div>
      <ul class="facts">{#each lesson.intro.facts as f}<li><Inline text={f} /></li>{/each}</ul>
    {/if}
    <div class="docs">Source: <a href={lesson.docs.url} target="_blank" rel="noopener noreferrer">{lesson.docs.label} ↗</a></div>
  </div>
  <div class="p-foot">
    <div class="nav">
      <button class="btn" aria-label="Previous" disabled={selected === null} onclick={() => onselect(selected === 0 ? null : (selected as number) - 1)}>←</button>
      <button class="btn cta" onclick={() => onselect(selected === null ? 0 : selected === n - 1 ? null : selected + 1)}>
        {selected === null ? `Start: ${lesson.items[0].label} →` : selected === n - 1 ? 'Back to overview ↺' : `Next: ${lesson.items[selected + 1].label} →`}
      </button>
    </div>
    <div class="hints"><kbd>←</kbd> <kbd>→</kbd> browse · <kbd>Esc</kbd> overview · <kbd>Space</kbd> pause</div>
  </div>
</aside>
