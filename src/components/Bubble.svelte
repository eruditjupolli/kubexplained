<script lang="ts">
  import Terminal from './Terminal.svelte';
  import { resolve, W, H } from '../lib/layout';
  import type { Bubble } from '../lib/types';

  let { bubble, onclose }: { bubble: Bubble; onclose?: () => void } = $props();
  const OFF = { top: [0, -44], bottom: [0, 44], left: [-64, 0], right: [64, 0] } as const;
  const TR = { top: 'translate(-50%,-100%)', bottom: 'translate(-50%,0)', left: 'translate(-100%,-50%)', right: 'translate(0,-50%)' } as const;
  const side = $derived(bubble.side ?? 'top');
  const pt = $derived(resolve(bubble.at));
  const x = $derived(((pt.x + OFF[side][0] + (bubble.dx ?? 0)) / W) * 100);
  const y = $derived(((pt.y + OFF[side][1] + (bubble.dy ?? 0)) / H) * 100);

  // Keep the bubble fully inside the stage, so it never covers the step strip below it.
  let el: HTMLElement | undefined = $state();
  let shiftX = $state(0);
  let shiftY = $state(0);
  $effect(() => {
    void x; void y;
    const box = el?.offsetParent;
    if (!el || !(box instanceof HTMLElement)) return;
    const fit = () => {
      const m = 8, b = box.getBoundingClientRect();
      const r = el!.getBoundingClientRect();
      const dx = r.left - shiftX, dy = r.top - shiftY; // position without the current shift
      const w = r.width, h = r.height;
      shiftX = Math.max(b.left + m - dx, Math.min(0, b.right - m - (dx + w)));
      shiftY = Math.max(b.top + m - dy, Math.min(0, b.bottom - m - (dy + h)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box); ro.observe(el);
    return () => ro.disconnect();
  });
</script>

<div class="bubble" bind:this={el} style:margin="{shiftY}px 0 0 {shiftX}px" style:left="{x}%" style:top="{y}%" style:transform={TR[side]} style:width={bubble.width ? `${bubble.width}cqw` : undefined}>
  <Terminal who={bubble.who} tabs={bubble.tabs} tab={bubble.tab} {onclose} />
</div>
