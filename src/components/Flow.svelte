<script lang="ts">
  import { untrack } from 'svelte';
  import { resolve } from '../lib/layout';
  import type { Waypoint } from '../lib/types';
  import { ui } from '../lib/state.svelte';

  let { path, seg = 1300 }: { path: Waypoint[]; seg?: number } = $props();
  const pts = $derived(path.map(resolve));
  const d = $derived('M' + pts.map(p => `${p.x},${p.y}`).join(' L'));
  let dot: SVGCircleElement | undefined = $state();
  let anim: Animation | undefined;

  $effect(() => {
    if (!dot || ui.reduced) return; // reduced motion: show the route, skip the moving dot
    const n = pts.length - 1, last = pts[n];
    const frames: Keyframe[] = pts.map((p, i) => ({ transform: `translate(${p.x}px,${p.y}px)`, offset: (i / n) * 0.8, opacity: 1 }));
    frames.push({ transform: `translate(${last.x}px,${last.y}px)`, offset: 0.92, opacity: 1 });
    frames.push({ transform: `translate(${last.x}px,${last.y}px)`, offset: 1, opacity: 0 });
    anim = dot.animate(frames, { duration: seg * n + seg * 0.7, iterations: Infinity, easing: 'ease-in-out' });
    if (untrack(() => ui.paused)) anim.pause();
    return () => { anim?.cancel(); anim = undefined; };
  });

  $effect(() => { if (ui.paused) anim?.pause(); else anim?.play(); });
</script>

<path class="flowline" {d} />
{#if ui.reduced}
  <circle class="packet" r="6" cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} />
{:else}
  <circle class="packet" r="6" bind:this={dot} />
{/if}
