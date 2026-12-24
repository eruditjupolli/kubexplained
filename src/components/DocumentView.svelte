<script lang="ts">
  import DocumentStage from './DocumentStage.svelte';
  import DetailPanel from './DetailPanel.svelte';
  import Strip from './Strip.svelte';
  import { progress, persist } from '../lib/state.svelte';
  import type { Detail, DocumentLesson } from '../lib/types';

  let { lesson, n, go }: { lesson: DocumentLesson; n: number | null; go: (n: number | null) => void } = $props();

  const count = $derived(lesson.fields.length);
  const selected = $derived(n === null ? null : Math.min(n, count - 1));
  const sel = $derived(selected === null ? null : lesson.fields[selected]);
  const visited = $derived(new Set(progress.visited[lesson.id] ?? []));
  const details = $derived<Detail[]>(lesson.fields.map(f => ({
    id: f.id, label: f.label, kicker: f.kicker, pair: [['WHO WRITES IT', f.writer], ['NEEDED?', f.needed]],
    summary: f.summary, key: f.key, facts: f.facts,
  })));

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
    if (e.key === 'ArrowRight') go(selected === null ? 0 : Math.min(count - 1, selected + 1));
    else if (e.key === 'ArrowLeft') go(selected === null || selected === 0 ? null : selected - 1);
    else if (e.key === 'Escape') go(null);
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="layout">
  <section class="stage-card">
    <div class="stage-top">
      <div class="status"><span class="r"><i></i>{visited.size} of {count} explored</span></div>
    </div>
    <div class="stage">
      <DocumentStage {lesson} {selected} onselect={i => go(i)} />
    </div>
    <Strip label={selected === null ? 'Overview' : `${selected + 1} / ${count}`} items={lesson.fields.map(f => f.label)} cur={selected ?? -1} isSeen={i => visited.has(lesson.fields[i].id)} onpick={i => go(i)} />
  </section>

  <DetailPanel docs={lesson.docs} intro={lesson.intro} items={details} {selected} noun="FIELDS" onselect={go} />
</div>
