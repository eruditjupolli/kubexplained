<script lang="ts">
  import Article from './Article.svelte';
  import type { Snippet } from 'svelte';
  import type { StepsLesson } from '../lib/types';

  let { lesson, step, practiceReady, onnav, onfinish, children }: {
    lesson: StepsLesson; step: number; practiceReady: boolean;
    onnav: (i: number) => void; onfinish: () => void; children?: Snippet;
  } = $props();
  const st = $derived(lesson.steps[step]);
  const n = $derived(lesson.steps.length);
  const last = $derived(step === n - 1);
</script>

<aside class="panel">
  <div class="p-body">
    <div class="eyebrow">
      <span>STEP {step + 1} OF {n}</span>
      <span class={['tag', { problem: st.kind === 'PROBLEM', recap: st.kind === 'RECAP' }]}>{st.kind}</span>
    </div>
    <h2>{st.title}</h2>
    <Article body={st.body} tips={st.tips}>{@render children?.()}</Article>
    <div class="docs">Source: <a href={lesson.docs.url} target="_blank" rel="noopener noreferrer">{lesson.docs.label} ↗</a></div>
  </div>
  <div class="p-foot">
    <div class="nav">
      <button class="btn" aria-label="Previous step" disabled={step === 0} onclick={() => onnav(step - 1)}>←</button>
      <button class="btn cta" onclick={() => (last ? onfinish() : onnav(step + 1))}>
        {last ? (practiceReady ? 'Try Practice →' : 'Replay lesson ↺') : `Next: ${lesson.steps[step + 1].label} →`}
      </button>
    </div>
    <div class="hints"><kbd>←</kbd> <kbd>→</kbd> step · <kbd>R</kbd> replay · <kbd>Space</kbd> pause</div>
  </div>
</aside>
