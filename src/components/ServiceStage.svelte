<script lang="ts">
  import Hex from './Hex.svelte';
  import Flow from './Flow.svelte';
  import type { Scene } from '../lib/types';

  let { scene }: { scene: Scene } = $props();
  const v = $derived(scene.svc);
  const pods = $derived(v?.pods ?? []);
  const dim = (id: 'client' | 'svc' | 'pods') => !!v?.dim?.includes(id);

  // Fixed layout (viewBox 960x600)
  const CLIENT = $derived<[number, number]>(v?.client?.outside ? [62, 315] : [215, 315]);
  const ENTRY = $derived<[number, number] | null>(v?.entry === 'nodeport' ? [205, 315] : v?.entry === 'loadbalancer' ? [150, 315] : null);
  const SVC: [number, number] = [395, 315];
  const spot = (i: number): [number, number] => [i % 2 === 0 ? 655 : 810, 215 + Math.floor(i / 2) * 115];
  const linked = (i: number) => pods[i].match !== false;
  const hitPath = $derived.by(() => {
    if (!v?.client) return null;
    const via = ENTRY ? [ENTRY] : [];
    const head = v.svc ? [CLIENT, ...via, SVC] : [CLIENT];
    if ((v.fail && v.svc) || v.hit === undefined || !pods[v.hit]) return head.length > 1 ? head : [CLIENT, spot(0)];
    return [...head, spot(v.hit)];
  });
  const addr = $derived(v?.svc ? v.svc : null);
  /** Where the red cross goes: on the Service, or on the Pod when there is no Service. */
  const failAt = $derived<[number, number]>(v?.svc ? [SVC[0] + 30, SVC[1] - 30] : [spot(v?.hit ?? 0)[0] - 36, spot(v?.hit ?? 0)[1] - 24]);
</script>

<svg viewBox="0 0 960 600" role="img" aria-label="A client calls a Service, which sends the request to one of the Pods behind it">
  <rect class="panel-bg" x="140" y="95" width="800" height="440" rx="20" stroke-dasharray={v?.client?.outside ? '6 6' : undefined} />
  <text class="ptitle" x="162" y="124">CLUSTER</text>

  {#if v}
    <rect class={['panel-bg', { dim: dim('pods') }]} x="555" y="140" width="365" height="375" rx="16" />
    <text class="ptitle" x="575" y="168">PODS</text>

    {#if addr}
      {#each pods as p, i}
        {#if linked(i)}
          <path class={['link', { dim: p.state !== 'running' }]} d="M{SVC[0] + 38},{SVC[1]} L{spot(i)[0] - 30},{spot(i)[1]}" />
        {/if}
      {/each}
    {/if}

    {#if v.client}
      {#if ENTRY}<path class="link" d="M{CLIENT[0] + 30},{CLIENT[1]} L{ENTRY[0] - 28},{ENTRY[1]}" /><path class="link" d="M{ENTRY[0] + 28},{ENTRY[1]} L{SVC[0] - 40},{SVC[1]}" />
      {:else if addr}<path class="link" d="M{CLIENT[0] + 30},{CLIENT[1]} L{SVC[0] - 40},{SVC[1]}" />{/if}
      <Hex id="client" x={CLIENT[0]} y={CLIENT[1]} r={28} icon="client" label={v.client.label} dim={dim('client')} />
    {/if}
    {#if ENTRY}
      <Hex id="entry" x={ENTRY[0]} y={ENTRY[1]} r={26} icon={v.entry === 'loadbalancer' ? 'cloud' : 'node'} label={v.entry === 'loadbalancer' ? 'cloud load balancer' : 'node :30080'} dim={dim('svc')} />
    {/if}
    {#if addr}
      <Hex id="svc" x={SVC[0]} y={SVC[1]} r={38} icon="service" label="Service {addr.name}" dim={dim('svc')} focus={!dim('svc') && !!v.dim} />
      <text class="wl-sub" x={SVC[0]} y={SVC[1] + 84}>{addr.type} {addr.addr}</text>
      <text class="wl-sub" x={SVC[0]} y={SVC[1] + 102}>selector {addr.selector}</text>
    {/if}
    {#if v.calls}<text class="wl-sub" x={(CLIENT[0] + SVC[0]) / 2} y={CLIENT[1] - 50}>{v.calls}</text>{/if}
    {#if v.portNote}<text class="wl-sub" x={(SVC[0] + 625) / 2 + 10} y={SVC[1] - 78}>{v.portNote}</text>{/if}

    {#each pods as p, i (i)}
      <g class={['pod-fx', p.state, { dim: dim('pods') }]}>
        <Hex id="pod-{i}" x={spot(i)[0]} y={spot(i)[1]} r={28} icon="pod" label={p.name} pod
          ghost={p.state === 'pending' || p.state === 'notready'} soft={p.state === 'terminating'} />
        {#if p.sub}<text class={['wl-sub', { mismatch: p.match === false }]} x={spot(i)[0]} y={spot(i)[1] + 66}>{p.sub}</text>{/if}
        {#if p.state === 'notready'}
          <circle class="wl-bad" cx={spot(i)[0] + 24} cy={spot(i)[1] - 22} r="9" /><text class="wl-badx" x={spot(i)[0] + 24} y={spot(i)[1] - 18}>!</text>
        {/if}
      </g>
    {/each}

    {#if hitPath}
      {#key `${v.hit}/${v.fail}/${scene.caption}`}<Flow path={hitPath} seg={520} />{/key}
      {#if v.fail}
        <circle class="wl-bad" cx={failAt[0]} cy={failAt[1]} r="12" /><text class="wl-badx" x={failAt[0]} y={failAt[1] + 5}>✕</text>
      {/if}
    {/if}
  {/if}
  {#if scene.caption}<text class="wl-cap" x="480" y="568">{scene.caption}</text>{/if}
</svg>
