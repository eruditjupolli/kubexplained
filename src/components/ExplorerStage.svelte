<script lang="ts">
  import Hex from './Hex.svelte';
  import Flow from './Flow.svelte';
  import { EXPLORER } from '../lib/layout';
  import type { ExplorerLesson } from '../lib/types';

  let { lesson, selected, visited, onselect }: {
    lesson: ExplorerLesson; selected: number | null; visited: Set<string>; onselect: (i: number) => void;
  } = $props();

  const [ax, ay] = EXPLORER.api;
  const f = EXPLORER.frame;
  const sel = $derived(selected === null ? null : lesson.items[selected]);
  const R = 34;
  const arrows = $derived(lesson.links.flatMap(l => {
    const a = lesson.items.find(i => i.id === l.from), b = lesson.items.find(i => i.id === l.to);
    return a && b ? [{ d: `M${a.x + R + 6},${a.y} L${b.x - R - 8},${b.y}`, label: l.label, x: (a.x + b.x) / 2, y: a.y - 10 }] : [];
  }));

  function press(e: KeyboardEvent, i: number) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onselect(i); }
  }
</script>

<svg viewBox="0 0 960 600" role="group" aria-label="{lesson.title}: choose an item to explore">
  <defs>
    <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" class="arrowhead" />
    </marker>
  </defs>

  <rect class="panel-bg cp" x={f.x} y={f.y} width={f.w} height={f.h} rx="18" />
  <text class="ptitle cp" x={f.x + 22} y={f.y + 28}>{lesson.frame}</text>

  <Hex id="api" x={ax} y={ay} r={30} icon="api" label="kube-apiserver" focus={!!sel} />
  <path class="link" d="M{ax},{ay + 34} L{ax},{f.y}" />

  {#each arrows as ar}
    <path class="owner" d={ar.d} marker-end="url(#arr)" />
    <text class="ltxt" x={ar.x} y={ar.y}>{ar.label}</text>
  {/each}

  {#each lesson.items as it, i (it.id)}
    <g class="item" role="button" tabindex="0" aria-label="{it.label}" aria-pressed={selected === i}
       onclick={() => onselect(i)} onkeydown={e => press(e, i)}>
      <Hex id={it.id} x={it.x} y={it.y} r={R} icon={it.icon} label={it.label}
           soft={selected !== null && selected !== i} focus={selected === i} />
      {#if visited.has(it.id)}<circle class="seen-dot" cx={it.x + 26} cy={it.y - 26} r="5" />{/if}
    </g>
  {/each}

  {#if sel}
    {#key sel.id}
      <Flow path={[[ax, ay], [sel.x, sel.y], [ax, ay]]} />
    {/key}
  {:else}
    <text class="hint-txt" x={EXPLORER.hint[0]} y={EXPLORER.hint[1]}>Click a controller to see what it watches and what it does</text>
  {/if}
</svg>
