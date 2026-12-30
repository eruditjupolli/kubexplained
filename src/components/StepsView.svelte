<script lang="ts">
  import Cluster from './Cluster.svelte';
  import WorkloadStage from './WorkloadStage.svelte';
  import ServiceStage from './ServiceStage.svelte';
  import ConfigStage from './ConfigStage.svelte';
  import Playground from './Playground.svelte';
  import { simulate, type RolloutParams } from '../lib/rollout';
  import LifecycleStage from './LifecycleStage.svelte';
  import TriageStage from './TriageStage.svelte';
  import SchedStage from './SchedStage.svelte';
  import IngressStage from './IngressStage.svelte';
  import Bubble from './Bubble.svelte';
  import Hotspot from './Hotspot.svelte';
  import Strip from './Strip.svelte';
  import LearnPanel from './LearnPanel.svelte';
  import PracticePanel from './PracticePanel.svelte';
  import { progress, ui, persist } from '../lib/state.svelte';
  import type { StepsLesson } from '../lib/types';

  let { lesson, mode, n, practiceReady, go }: {
    lesson: StepsLesson; mode: 'learn' | 'practice'; n: number | null; practiceReady: boolean;
    go: (mode: 'learn' | 'practice', n: number) => void;
  } = $props();
  let replay = $state(0);
  let open = $state(false);

  const step = $derived(Math.min(n ?? 0, lesson.steps.length - 1));
  const q = $derived(Math.min(n ?? 0, lesson.practice.length - 1));
  const baseScene = $derived(mode === 'learn' ? lesson.steps[step].scene : lesson.practice[q].scene);

  // Playground: the learner's settings drive a simulated rolling update.
  let pg = $state<RolloutParams>({ replicas: 3, maxSurge: 1, maxUnavailable: 0, startTicks: 2, broken: false });
  const sim = $derived(simulate(pg));
  const showPg = $derived(mode === 'learn' && !!lesson.steps[step].playground);
  const frames = $derived(showPg ? [...sim.frames, sim.frames[sim.frames.length - 1], sim.frames[sim.frames.length - 1]] : baseScene.frames);
  const cap = $derived(frames ? Math.max(0, ...frames.flatMap(f => (f.rows ?? []).map(r => Math.max(r.want, r.pods.length)))) : undefined);

  // Animation clock: loops through the frames of a scene. Reduced motion shows the final frame only.
  let fi = $state(0);
  $effect(() => { void frames; void replay; fi = 0; });
  $effect(() => {
    if (!frames || frames.length < 2 || ui.paused || ui.reduced) return;
    const id = setInterval(() => { fi = (fi + 1) % frames.length; }, baseScene.frameMs ?? 2800);
    return () => clearInterval(id);
  });
  const frame = $derived(frames ? frames[ui.reduced ? frames.length - 1 : Math.min(fi, frames.length - 1)] : undefined);
  const scene = $derived(frame ? { ...baseScene, ...frame } : baseScene);
  const key = $derived(`${mode}/${mode === 'learn' ? step : q}/${replay}`);
  const ex = $derived(mode === 'learn' ? lesson.steps[step].example : undefined);
  // A new step starts with the terminal closed.
  $effect(() => { void key; open = false; });
  const count = (s: string[]) => (scene.rows ?? []).reduce((n, r) => n + r.pods.filter(p => s.includes(p)).length, 0);
  const svcCount = (s: string[]) => (scene.ing ? scene.ing.svcs.flatMap(x => x.pods) : scene.svc?.pods ?? []).filter(p => s.includes(p.state)).length;
  const schedPods = $derived(scene.sched ? scene.sched.nodes.reduce((n, x) => n + x.pods.filter(p => p.state !== 'oom').length, 0) : 0);
  const running = $derived(scene.sched ? schedPods : scene.cfg ? (scene.cfg.pod.state === 'running' ? 1 : 0) : scene.svc || scene.ing ? svcCount(['running']) : scene.rows ? count(['running']) : (scene.pods?.[0] ?? 3));
  const pending = $derived(scene.sched ? (scene.sched.pod?.state === 'pending' || scene.sched.pod?.state === 'oom' ? 1 : 0) : scene.cfg ? (scene.cfg.pod.state === 'running' ? 0 : 1) : scene.svc || scene.ing ? svcCount(['pending', 'notready']) : scene.rows ? count(['pending', 'crashing']) : (scene.pods?.[1] ?? 0));

  // Record progress as steps are seen.
  $effect(() => {
    if (mode !== 'learn') return;
    const prev = progress.seen[lesson.id] ?? 0;
    progress.seen[lesson.id] = Math.max(prev, step);
    if (step === lesson.steps.length - 1) progress.done[lesson.id] = true;
    persist();
  });

  function onKey(e: KeyboardEvent) {
    if (mode !== 'learn' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') go('learn', Math.min(lesson.steps.length - 1, step + 1));
    else if (e.key === 'ArrowLeft') go('learn', Math.max(0, step - 1));
    else if (e.key.toLowerCase() === 'r') replay++;
    else if (e.key === 'Escape') open = false;
    else if (e.key.toLowerCase() === 't' && ex) open = !open;
    else if (e.key === ' ' && !(e.target instanceof Element && e.target.closest('button, a'))) { e.preventDefault(); ui.paused = !ui.paused; }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="layout">
  <section class="stage-card">
    <div class="stage-top">
      <div class="status">
        {#if scene.life}
          <span class="r"><i></i>traffic in {scene.life.traffic.filter(c => c === 'on').length} of {scene.life.container.length} moments</span>
        {:else if scene.tri}
          <span class="r"><i></i>{scene.tri.stages.filter(s => s === 'ok').length} of {scene.tri.stages.length} stages passing</span>
          {#if scene.tri.stages.includes('fail')}<span class="p bad"><i></i>1 failing</span>{/if}
        {:else}
          <span class="r"><i></i>{running} Pods running</span>
          {#if pending}<span class="p"><i></i>{pending} pending</span>{/if}
        {/if}
      </div>
      <div class="tools">
        <button class="icon-btn sm" title="Replay (R)" aria-label="Replay" onclick={() => replay++}>↻</button>
        <button class="icon-btn sm" title="Pause (Space)" aria-label={ui.paused ? 'Play animation' : 'Pause animation'} onclick={() => (ui.paused = !ui.paused)}>{ui.paused ? '▶' : '❚❚'}</button>
      </div>
    </div>
    {#key key}
      <div class="stage">
        {#if lesson.stage === 'workload'}<WorkloadStage {scene} {cap} />{:else if lesson.stage === 'service'}<ServiceStage {scene} />{:else if lesson.stage === 'config'}<ConfigStage {scene} />{:else if lesson.stage === 'ingress'}<IngressStage {scene} />{:else if lesson.stage === 'sched'}<SchedStage {scene} />{:else if lesson.stage === 'triage'}<TriageStage {scene} />{:else if lesson.stage === 'lifecycle'}<LifecycleStage {scene} />{:else}<Cluster {scene} />{/if}
        {#if mode === 'practice'}{#each scene.bubbles ?? [] as b}<Bubble bubble={b} />{/each}{/if}
        {#if ex && ex.at}
          {#if !open}<Hotspot at={ex.at} fixed={lesson.stage !== undefined && lesson.stage !== 'cluster' && lesson.stage !== 'config'} {open} label="inspect" onclick={() => (open = true)} />{/if}
          {#if open}<Bubble bubble={{ at: ex.at, who: ex.who, tab: ex.tab, tabs: ex.tabs, side: ex.side ?? 'right', dy: 4 }} onclose={() => (open = false)} />{/if}
        {/if}
      </div>
    {/key}
    {#if mode === 'learn'}
      <Strip label="Step {step + 1} / {lesson.steps.length}" items={lesson.steps.map(s => s.label)} cur={step} isSeen={i => i <= (progress.seen[lesson.id] ?? 0)} onpick={i => go('learn', i)} />
    {:else}
      <Strip label="Question {q + 1} / {lesson.practice.length}" items={lesson.practice.map(p => p.title)} cur={q} isSeen={i => i <= q} onpick={i => go('practice', i)} />
    {/if}
  </section>

  {#if mode === 'learn'}
    {#key step}
      <LearnPanel {lesson} {step} {practiceReady} onnav={i => go('learn', i)} onfinish={() => (practiceReady ? go('practice', 0) : go('learn', 0))}>
      {#if showPg}<Playground bind:pg stats={sim.stats} onreplay={() => replay++} />{/if}
    </LearnPanel>
    {/key}
  {:else}
    {#key `${q}/${replay}`}
      <PracticePanel {lesson} {q} onnav={i => go('practice', i)} onfinish={() => go('learn', 0)} />
    {/key}
  {/if}
</div>
