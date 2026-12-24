<script lang="ts">
  import Hex from './Hex.svelte';
  import Flow from './Flow.svelte';
  import { HEXES, POS, WORKERS, W, H } from '../lib/layout';
  import type { ElId, Scene } from '../lib/types';

  let { scene }: { scene: Scene } = $props();
  const isDim = (id: ElId) => !!scene.focus && !scene.focus.includes(id);
  const isFocus = (id: ElId) => !!scene.focus && scene.focus.includes(id) && id !== 'user';
</script>

<svg viewBox="0 0 {W} {H}" role="img" aria-label="Diagram of a Kubernetes cluster: a control plane above three worker nodes">
  <rect class="panel-bg cp" x="240" y="30" width="480" height="200" rx="18" />
  <text class="ptitle cp" x="262" y="58">CONTROL PLANE</text>
  {#each WORKERS as w}
    <path class="link" d="M480,230 L{w.cx},340" />
  {/each}
  {#each WORKERS as w}
    <rect class="panel-bg" x={w.cx - 140} y="340" width="280" height="210" rx="18" />
    <text class="ptitle" x={w.cx - 118} y="368">{w.name.toUpperCase()}</text>
    <circle class="led" cx={w.cx + 118} cy="363" r="4.5" />
  {/each}

  <g class={['el', { dim: isDim('user') }]} data-id="user">
    <circle class="user-ico" cx="90" cy="113" r="12" />
    <path class="user-ico" d="M70,149 q0,-26 20,-26 q20,0 20,26 z" />
    <text class="lbl" x="90" y="169">you (kubectl)</text>
  </g>

  {#each HEXES as h (h.id)}
    <Hex id={h.id} x={POS[h.pos].x} y={POS[h.pos].y} r={h.r} icon={h.icon} label={h.label} pod={h.pod} dim={isDim(h.id)} focus={isFocus(h.id)} />
  {/each}

  {#if scene.newpod === 'pending'}
    <Hex id="np" x={POS['np-pending'].x} y={POS['np-pending'].y} r={30} icon="pod" label="web-3" pod ghost dim={isDim('np')} focus={isFocus('np')} />
  {:else if scene.newpod === 'placed' || scene.newpod === 'running'}
    <Hex id="np" x={POS['np-placed'].x} y={POS['np-placed'].y} r={30} icon="pod" label="web-3" pod ghost={scene.newpod === 'placed'} dim={isDim('np')} focus={isFocus('np')} />
  {/if}

  {#each scene.flows ?? [] as path}
    <Flow {path} />
  {/each}
</svg>
