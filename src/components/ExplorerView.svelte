<script lang="ts">
  import ExplorerStage from './ExplorerStage.svelte';
  import DetailPanel from './DetailPanel.svelte';
  import Strip from './Strip.svelte';
  import Bubble from './Bubble.svelte';
  import { EXPLORER } from '../lib/layout';
  import { progress, ui, persist } from '../lib/state.svelte';
  import type { Detail, ExplorerLesson } from '../lib/types';

  let { lesson, n, go }: { lesson: ExplorerLesson; n: number | null; go: (n: number | null) => void } = $props();
  let replay = $state(0);
  let open = $state(false);

  const count = $derived(lesson.items.length);
  const selected = $derived(n === null ? null : Math.min(n, count - 1));
  const sel = $derived(selected === null ? null : lesson.items[selected]);
  const details = $derived<Detail[]>(lesson.items.map(i => ({
    id: i.id, label: i.label, name: i.name, kicker: i.kicker, pair: [['WATCHES', i.watches], ['ACTS ON', i.acts]],
    body: i.body, tips: i.tips,
  })));
  $effect(() => { void selected; open = false; });
  const visited = $derived(new Set(progress.visited[lesson.id] ?? []));

  $effect(() => {
    if (!sel) return;
    const list = progress.visited[lesson.id] ?? [];
    if (!list.includes(sel.id)) {
      progress.visited[lesson.id] = [...list, sel.id];
      if (progress.visited[lesson.id].length === count) progress.done[lesson.id] = true;
      persist();
    }
  });

  function onKey(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const onControl = e.target instanceof Element && e.target.closest('button, [role="button"], a');
    if (e.key === 'ArrowRight') go(selected === null ? 0 : Math.min(count - 1, selected + 1));
    else if (e.key === 'ArrowLeft') go(selected === null || selected === 0 ? null : selected - 1);
    else if (e.key === 'Escape') { if (open) open = false; else go(null); }
    else if (e.key.toLowerCase() === 't' && sel) open = !open;
    else if (e.key.toLowerCase() === 'r') replay++;
    else if (e.key === ' ' && !onControl) { e.preventDefault(); ui.paused = !ui.paused; }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="layout">
  <section class="stage-card">
    <div class="stage-top">
      <div class="status"><span class="r"><i></i>{visited.size} of {count} explored</span></div>
      <div class="tools">
        <button class="icon-btn sm" title="Replay (R)" aria-label="Replay" onclick={() => replay++}>↻</button>
        <button class="icon-btn sm" title="Pause (Space)" aria-label={ui.paused ? 'Play animation' : 'Pause animation'} onclick={() => (ui.paused = !ui.paused)}>{ui.paused ? '▶' : '❚❚'}</button>
      </div>
    </div>
    {#key replay}
      <div class="stage">
        <ExplorerStage {lesson} {selected} {visited} onselect={i => go(i)} />
        {#if sel}
          <button class={['openterm', { open }]} aria-expanded={open} onclick={() => (open = !open)}>
            <span class="hs-dot"></span>{open ? 'Close terminal' : `Open terminal: ${sel.name}`}
          </button>
          {#if open}
            {#key sel.id}
              <Bubble bubble={{ at: EXPLORER.dock, side: 'bottom', dy: 40, width: 56, who: sel.example.who, tab: sel.example.tab, tabs: sel.example.tabs }} onclose={() => (open = false)} />
            {/key}
          {/if}
        {/if}
      </div>
    {/key}
    <Strip label={selected === null ? 'Overview' : `${selected + 1} / ${count}`} items={lesson.items.map(i => i.label)} cur={selected ?? -1} isSeen={i => visited.has(lesson.items[i].id)} onpick={i => go(i)} />
  </section>

  <DetailPanel docs={lesson.docs} intro={lesson.intro} items={details} {selected} noun="CONTROLLERS" onselect={go} />
</div>
