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
</script>

<div class="bubble" style:left="{x}%" style:top="{y}%" style:transform={TR[side]} style:width={bubble.width ? `${bubble.width}cqw` : undefined}>
  <Terminal who={bubble.who} tabs={bubble.tabs} tab={bubble.tab} {onclose} />
</div>
