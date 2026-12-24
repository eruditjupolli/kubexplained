<script lang="ts">
  import { ICONS, hexPoints } from '../lib/layout';
  import type { IconName } from '../lib/types';
  let { id, x, y, r, icon, label, pod = false, dim = false, soft = false, focus = false, ghost = false }: {
    id: string; x: number; y: number; r: number; icon: IconName; label: string;
    pod?: boolean; dim?: boolean; soft?: boolean; focus?: boolean; ghost?: boolean;
  } = $props();
  const s = $derived(r / 17);
</script>

<g class={['el', { pod, dim, soft, focus, ghost }]} data-id={id}>
  <polygon class="hexp" points={hexPoints(x, y, r)} />
  <g class="ico" transform="translate({x - 12 * s},{y - 12 * s}) scale({s})">
    {#each ICONS[icon] as prim}
      {#if prim.t === 'path'}<path d={prim.d} class={{ fillc: prim.fill }} />
      {:else if prim.t === 'rect'}<rect x={prim.x} y={prim.y} width={prim.w} height={prim.h} rx={prim.rx} class={{ fillc: prim.fill }} />
      {:else}<ellipse cx={prim.cx} cy={prim.cy} rx={prim.rx} ry={prim.ry} />{/if}
    {/each}
  </g>
  <text class="lbl" x={x} y={y + r + 17}>{label}</text>
</g>
