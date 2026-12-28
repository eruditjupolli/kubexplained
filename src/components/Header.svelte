<script lang="ts">
  import { levels, levelOf, findLesson, type LevelId } from '../lessons';
  import { progress, setTheme } from '../lib/state.svelte';
  import type { Lesson } from '../lib/types';

  let { lesson, mode, practiceReady, onmode, onlesson }: {
    lesson: Lesson; mode: 'learn' | 'practice'; practiceReady: boolean;
    onmode: (m: 'learn' | 'practice') => void; onlesson: (id: string) => void;
  } = $props();

  let open = $state(false);
  const home = $derived(levelOf(lesson.id));
  // The menu opens on the level of the current lesson, and the learner can browse the other levels.
  let picked = $state<LevelId | null>(null);
  const shown = $derived(levels.find(l => l.id === (picked ?? home?.id)) ?? levels[0]);
  const idx = $derived(home ? home.items.findIndex(c => c.id === lesson.id) : 0);
  const pad = (n: number) => String(n + 1).padStart(2, '0');
  const live = (l: (typeof levels)[number]) => l.items.filter(i => i.id);
  const doneIn = (l: (typeof levels)[number]) => live(l).filter(i => progress.done[i.id!]).length;
  const dark = $derived((progress.theme ?? 'dark') === 'dark');
</script>

<svelte:window onclick={e => { if (!(e.target as Element).closest('.picker')) { open = false; picked = null; } }} />

<header class="topbar">
  <a class="brand" href="#/">
    <svg class="helm" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="2.4" /><circle cx="16" cy="16" r="3.2" fill="currentColor" /><g stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M16 13V4" /><path d="M18.4 14.2l6.9-5.5" /><path d="M19 16.9l8.6 2" /><path d="M17.2 19.2l3.8 7.9" /><path d="M14.8 19.2l-3.8 7.9" /><path d="M13 16.9l-8.6 2" /><path d="M13.6 14.2L6.7 8.7" /></g></svg>
    <span>Kub<em>explained</em></span>
  </a>

  <div class="picker">
    <button class="picker-btn" aria-haspopup="true" aria-expanded={open} onclick={() => { open = !open; picked = null; }}>
      <span class="n">{pad(idx)}</span>{lesson.title}<span class="n">▾</span>
    </button>
    {#if open}
      <div class="menu">
        <div class="lvls" role="tablist" aria-label="Level">
          {#each levels as l}
            <button role="tab" aria-selected={l.id === shown.id} class={['lvl', { on: l.id === shown.id }]} onclick={() => (picked = l.id)}>
              {l.title}
              <span class="lc">{live(l).length ? `${doneIn(l)}/${live(l).length}` : 'soon'}</span>
            </button>
          {/each}
        </div>
        <p class="blurb">{shown.blurb}</p>
        {#if !live(shown).length}<p class="soonnote">These lessons are being planned. The topics below are a first idea and may change.</p>{/if}
        {#each shown.items as c, i}
          <button class={{ cur: c.id === lesson.id }} disabled={!c.id} onclick={() => { open = false; picked = null; if (c.id) onlesson(c.id); }}>
            <span class="n">{pad(i)}</span>{c.title}
            <span class={['tag', { ok: c.id && progress.done[c.id] }]}>{c.id ? (progress.done[c.id] ? '✓' : `${findLesson(c.id)?.minutes} min`) : 'soon'}</span>
          </button>
        {/each}
        {#if live(shown).length}
          <hr />
          <div class="foot">{doneIn(shown)} of {live(shown).length} {shown.title.toLowerCase()} lessons done. Jump anywhere.</div>
        {/if}
      </div>
    {/if}
  </div>

  <nav class="seg" aria-label="Mode">
    <button class={{ on: mode === 'learn' }} onclick={() => onmode('learn')}>Learn</button>
    <button class={{ on: mode === 'practice' }} disabled={!practiceReady} onclick={() => onmode('practice')}>
      Practice{#if !practiceReady}<span class="soonb">soon</span>{/if}
    </button>
  </nav>
  <button class="icon-btn" aria-label="Switch to {dark ? 'light' : 'dark'} mode" onclick={() => setTheme(dark ? 'light' : 'dark')}>◐</button>
</header>
