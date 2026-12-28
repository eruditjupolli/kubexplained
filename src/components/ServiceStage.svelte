<script lang="ts">
  import Hex from './Hex.svelte';
  import Flow from './Flow.svelte';
  import type { Scene } from '../lib/types';

  let { scene }: { scene: Scene } = $props();
  const v = $derived(scene.svc);
  const pods = $derived(v?.pods ?? []);
  const dim = (id: 'client' | 'svc' | 'pods') => !!v?.dim?.includes(id);

  // Fixed layout (viewBox 960x600). Pods sit in one column so the lines from the Service never cross.
  const CLIENT = $derived<[number, number]>(v?.client?.outside ? [62, 315] : [215, 315]);
  const ENTRY = $derived<[number, number] | null>(v?.entry === 'nodeport' ? [205, 315] : v?.entry === 'loadbalancer' ? [150, 315] : null);
  const SVC: [number, number] = [395, 315];
  const R_POD = 26, R_SVC = 38;
  const spot = (i: number): [number, number] => [650, 215 + i * 92];
  const linked = (i: number) => pods[i].match !== false;

  /** A line from the Service to a Pod, trimmed to the edges of the two hexagons. */
  const link = (i: number) => {
    const [px, py] = spot(i);
    const dx = px - SVC[0], dy = py - SVC[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    return `M${(SVC[0] + ux * (R_SVC + 4)).toFixed(1)},${(SVC[1] + uy * (R_SVC + 4)).toFixed(1)} L${(px - ux * (R_POD + 4)).toFixed(1)},${(py - uy * (R_POD + 4)).toFixed(1)}`;
  };

  const hitPath = $derived.by(() => {
    if (!v?.client) return null;
    const via = ENTRY ? [ENTRY] : [];
    const head = v.svc ? [CLIENT, ...via, SVC] : [CLIENT];
    if ((v.fail && v.svc) || v.hit === undefined || !pods[v.hit]) return head.length > 1 ? head : null;
    return [...head, spot(v.hit)];
  });
  const addr = $derived(v?.svc ? v.svc : null);
  /** Where the red cross goes: on the Service, or on the Pod when there is no Service. */
  const failAt = $derived<[number, number]>(v?.svc ? [SVC[0] + 30, SVC[1] - 30] : [spot(v?.hit ?? 0)[0] - 36, spot(v?.hit ?? 0)[1] - 24]);
  const flowKey = $derived(`${v?.hit}/${v?.fail}/${scene.caption}`);
</script>

<svg viewBox="0 0 960 600" role="img" aria-label="A client calls a Service, which sends the request to one of the Pods behind it">
  <rect class="panel-bg" x="140" y="95" width="800" height="440" rx="20" stroke-dasharray={v?.client?.outside ? '6 6' : undefined} />
  <text class="ptitle" x="162" y="124">CLUSTER</text>

  {#if v}
    <rect class={['panel-bg', { dim: dim('pods') }]} x="560" y="135" width="360" height="385" rx="16" />
    <text class="ptitle" x="580" y="162">PODS</text>

    {#if addr}
      {#each pods as p, i}
        {#if linked(i)}<path class={['link', { dim: p.state !== 'running' }]} d={link(i)} />{/if}
      {/each}
    {/if}

    {#if v.client}
      {#if ENTRY}<path class="link" d="M{CLIENT[0] + 30},{CLIENT[1]} L{ENTRY[0] - 28},{ENTRY[1]}" /><path class="link" d="M{ENTRY[0] + 28},{ENTRY[1]} L{SVC[0] - 42},{SVC[1]}" />
      {:else if addr}<path class="link" d="M{CLIENT[0] + 30},{CLIENT[1]} L{SVC[0] - 42},{SVC[1]}" />{/if}
      <Hex id="client" x={CLIENT[0]} y={CLIENT[1]} r={28} icon="client" label={v.client.label} dim={dim('client')} />
    {/if}
    {#if ENTRY}
      <Hex id="entry" x={ENTRY[0]} y={ENTRY[1]} r={26} icon={v.entry === 'loadbalancer' ? 'cloud' : 'node'} label={v.entry === 'loadbalancer' ? 'cloud load balancer' : 'node :30080'} dim={dim('svc')} />
    {/if}
    {#if addr}
      <Hex id="svc" x={SVC[0]} y={SVC[1]} r={R_SVC} icon="service" label="Service {addr.name}" dim={dim('svc')} focus={!dim('svc') && !!v.dim} />
      <text class="wl-sub" x={SVC[0]} y={SVC[1] + 84}>{addr.type} {addr.addr}</text>
      <text class="wl-sub" x={SVC[0]} y={SVC[1] + 102}>selector {addr.selector}</text>
    {/if}
    {#if v.calls}<text class="wl-sub" x={(CLIENT[0] + SVC[0]) / 2} y={CLIENT[1] - 22}>{v.calls}</text>{/if}
    {#if v.portNote}<text class="wl-sub" x="470" y="176">{v.portNote}</text>{/if}

    {#each pods as p, i (i)}
      <g class={['pod-fx', p.state, { dim: dim('pods') }]}>
        <Hex id="pod-{i}" x={spot(i)[0]} y={spot(i)[1]} r={R_POD} icon="pod" label="" pod
          ghost={p.state === 'pending' || p.state === 'notready'} soft={p.state === 'terminating'} />
        <text class="pl-name" x={spot(i)[0] + 42} y={spot(i)[1] - 2}>{p.name}</text>
        {#if p.sub}<text class={['pl-sub', { mismatch: p.match === false }]} x={spot(i)[0] + 42} y={spot(i)[1] + 16}>{p.sub}</text>{/if}
        {#if p.check}
          <g class={['pl-check', p.check.ok ? 'ok' : 'no']}>
            <rect x="790" y={spot(i)[1] - 14} width="112" height="28" rx="14" />
            <text x="846" y={spot(i)[1] + 5}>{p.check.ok ? '✓' : '✕'} {p.check.text}</text>
          </g>
        {/if}
        {#if p.state === 'notready'}
          <circle class="wl-bad" cx={spot(i)[0] + 22} cy={spot(i)[1] - 20} r="9" /><text class="wl-badx" x={spot(i)[0] + 22} y={spot(i)[1] - 16}>!</text>
        {/if}
      </g>
    {/each}

    {#if hitPath}
      {#key flowKey}<Flow path={hitPath} once ms={Math.min(2000, (scene.frameMs ?? 2800) * 0.6)} />{/key}
      {#if v.fail}
        <circle class="wl-bad" cx={failAt[0]} cy={failAt[1]} r="12" /><text class="wl-badx" x={failAt[0]} y={failAt[1] + 5}>✕</text>
      {/if}
    {/if}
  {/if}
  {#if scene.caption}<text class="wl-cap" x="480" y="570">{scene.caption}</text>{/if}
</svg>
