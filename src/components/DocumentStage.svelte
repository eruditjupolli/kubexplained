<script lang="ts">
  import Terminal from './Terminal.svelte';
  import { tokenize } from '../lib/yaml';
  import type { DocumentLesson } from '../lib/types';

  let { lesson, selected, onselect }: {
    lesson: DocumentLesson; selected: number | null; onselect: (i: number) => void;
  } = $props();

  let hover: number | null = $state(null);
  let open = $state(false);
  $effect(() => { void selected; open = false; });

  const inField = (f: number, line: number) => lesson.fields[f].lines.some(([a, b]) => line >= a && line <= b);
  const span = (f: number) => lesson.fields[f].lines.reduce((s, [a, b]) => s + (b - a + 1), 0);
  /** The most specific field for each line (the smallest one that contains it). */
  const owner = $derived(lesson.yaml.map((_, i) => {
    let best: number | null = null;
    lesson.fields.forEach((_f, f) => { if (inField(f, i + 1) && (best === null || span(f) < span(best))) best = f; });
    return best;
  }));
  const sel = $derived(selected === null ? null : lesson.fields[selected]);
  const toks = $derived(lesson.yaml.map(tokenize));
</script>

<div class="docstage">
  <div class="codewin" role="group" aria-label="{lesson.file}, read only. Use the step bar to browse its parts.">
    <div class="code-bar">
      <span class="dots"><i></i><i></i><i></i></span><span class="who">{lesson.file}</span><span class="ro">read-only</span>
    </div>
    <div class="code-body">
      {#each lesson.yaml as _line, i}
        <button tabindex="-1" aria-label="Line {i + 1}: select {owner[i] === null ? 'nothing' : lesson.fields[owner[i] as number].label}"
          class={['ln', {
            ghost: i + 1 >= lesson.ghostFrom,
            on: selected !== null && inField(selected, i + 1),
            off: selected !== null && !inField(selected, i + 1),
            hover: hover !== null && inField(hover, i + 1) && selected !== hover,
          }]}
          onmouseenter={() => (hover = owner[i])} onmouseleave={() => (hover = null)}
          onclick={() => owner[i] !== null && onselect(owner[i] as number)}>
          <span class="no">{i + 1}</span><span class="tx">{#each toks[i] as t}<span class="y-{t.k}">{t.v}</span>{/each}</span>
        </button>
      {/each}
    </div>
  </div>

  <div class="docaside">
    <div class="hintcard">
      <b>{sel ? sel.label : 'Click any line of the manifest'}</b>
      <span>{sel ? `${sel.writer} writes this part.` : 'to see what it means and how Kubernetes uses it.'}</span>
      <div class="legend2">
        <span><i class="sw you"></i>Lines you write</span>
        <span><i class="sw k8s"></i>Lines Kubernetes writes</span>
      </div>
      {#if sel}
        <button class={['openterm static', { open }]} aria-expanded={open} onclick={() => (open = !open)}>
          <span class="hs-dot"></span>{open ? 'Close terminal' : 'Open terminal'}
        </button>
      {/if}
    </div>
    {#if sel && open}
      {#key sel.id}<Terminal who={sel.example.who} tab={sel.example.tab} tabs={sel.example.tabs} onclose={() => (open = false)} />{/key}
    {/if}
  </div>
</div>
