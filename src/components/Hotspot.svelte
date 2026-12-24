<script lang="ts">
  import { resolve, W, H } from '../lib/layout';
  import type { Waypoint } from '../lib/types';

  let { at, open, label = 'inspect', onclick }: { at: Waypoint; open: boolean; label?: string; onclick: () => void } = $props();
  const pt = $derived(resolve(at));
  const x = $derived(((pt.x + 30) / W) * 100);
  const y = $derived(((pt.y - 34) / H) * 100);
</script>

<button class={['hotspot', { open }]} style:left="{x}%" style:top="{y}%" aria-expanded={open} aria-label="{open ? 'Close' : 'Open'} terminal: {label}" {onclick}>
  <span class="hs-dot"></span><span class="hs-t">{open ? 'close' : label}</span>
</button>
