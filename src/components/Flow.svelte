<script lang="ts">
  import { untrack } from 'svelte';
  import { resolve } from '../lib/layout';
  import type { Waypoint } from '../lib/types';
  import { ui } from '../lib/state.svelte';

  /** `once` plays a single trip of `ms` milliseconds and rests on the last point, so an animation
   that is timed by frames never restarts in the middle of one. */
  let { path, seg = 1300, once = false, ms }: { path: Waypoint[]; seg?: number; once?: boolean; ms?: number } = $props();
  const pts = $derived(path.map(resolve));
  const d = $derived('M' + pts.map(p => `${p.x},${p.y}`).join(' L'));
  let dot: SVGCircleElement | undefined = $state();
  let anim: Animation | undefined;

  $effect(() => {
    if (!dot || ui.reduced) return; // reduced motion: show the route, skip the moving dot
    const n = pts.length - 1, last = pts[n];
    if (once) {
      const keys: Keyframe[] = pts.map((p, i) => ({ transform: `translate(${p.x}px,${p.y}px)`, offset: i / n, opacity: 1 }));
      anim = dot.animate(keys, { duration: ms ?? seg * n, delay: 350, iterations: 1, fill: 'both', easing: 'ease-in-out' });
    } else {
      const frames: Keyframe[] = pts.map((p, i) => ({ transform: `translate(${p.x}px,${p.y}px)`, offset: (i / n) * 0.8, opacity: 1 }));
      frames.push({ transform: `translate(${last.x}px,${last.y}px)`, offset: 0.92, opacity: 1 });
      frames.push({ transform: `translate(${last.x}px,${last.y}px)`, offset: 1, opacity: 0 });
      anim = dot.animate(frames, { duration: seg * n + seg * 0.7, iterations: Infinity, easing: 'ease-in-out' });
    }
    if (untrack(() => ui.paused)) anim.pause();
    return () => { anim?.cancel(); anim = undefined; };
  });

  $effect(() => { if (ui.paused) anim?.pause(); else if (anim?.playState === 'paused') anim.play(); });
</script>

<path class="flowline" {d} />
{#if ui.reduced}
  <circle class="packet" r="6" cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} />
{:else}
  <circle class="packet" r="6" bind:this={dot} />
{/if}
