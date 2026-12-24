<script lang="ts">
  import Inline from './Inline.svelte';
  import type { StepsLesson } from '../lib/types';

  let { lesson, q, onnav, onfinish }: {
    lesson: StepsLesson; q: number; onnav: (i: number) => void; onfinish: () => void;
  } = $props();
  const question = $derived(lesson.practice[q]);
  const n = $derived(lesson.practice.length);
  let answered: number | null = $state(null);
  const chosen = $derived(answered === null ? null : question.options[answered]);
  const solved = $derived(!!chosen?.ok);
</script>

<aside class="panel">
  <div class="p-body">
    <div class="eyebrow"><span>PRACTICE</span><span class="tag">Q{q + 1} / {n}</span></div>
    <h2>{question.title}</h2>
    <p class="lead"><Inline text={question.prompt} /></p>
    {#each question.options as o, i}
      <button class={['opt', { right: answered === i ? o.ok : solved && o.ok, wrong: answered === i && !o.ok }]} disabled={solved} onclick={() => (answered = i)}>
        <b>{'ABCD'[i]}</b><span>{o.t}</span>
      </button>
    {/each}
    {#if chosen}
      <div class={['why', { right: chosen.ok, wrong: !chosen.ok }]}>{chosen.ok ? '✓ ' : '✗ '}<Inline text={chosen.why} /></div>
    {/if}
    <div class="docs">Stuck? <a href="#/{lesson.id}/learn/{question.review}">Review the lesson step</a></div>
  </div>
  <div class="p-foot">
    <div class="nav">
      <button class="btn" aria-label="Reset" disabled={answered === null} onclick={() => (answered = null)}>↺</button>
      <button class="btn cta" disabled={!solved} onclick={() => (q < n - 1 ? onnav(q + 1) : onfinish())}>
        {q < n - 1 ? 'Next question →' : 'Back to lesson'}
      </button>
    </div>
  </div>
</aside>
