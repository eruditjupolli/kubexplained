<script lang="ts">
  import Hex from './Hex.svelte';
  import Flow from './Flow.svelte';
  import type { Scene } from '../lib/types';

  let { scene }: { scene: Scene } = $props();
  const v = $derived(scene.ing);
  const svcs = $derived(v?.svcs ?? []);
  const ing = $derived(v?.ingress);

  // Fixed layout (viewBox 960x600).
  const CLIENT: [number, number] = [62, 310];
  const ING: [number, number] = [270, 290];
  const R_ING = 36, R_SVC = 30, R_POD = 24;
  const svcPos = (i: number): [number, number] => (svcs.length === 1 ? [520, 310] : [520, 215 + i * 190]);
  const podPos = (s: number, j: number): [number, number] => {
    const m = svcs[s].pods.length, [, y] = svcPos(s);
    return [745, y + (j - (m - 1) / 2) * 76];
  };

  /** A straight line between two points, trimmed to the edges of the hexagons at each end. */
  const line = (a: [number, number], b: [number, number], ra: number, rb: number) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    return `M${(a[0] + ux * (ra + 4)).toFixed(1)},${(a[1] + uy * (ra + 4)).toFixed(1)} L${(b[0] - ux * (rb + 4)).toFixed(1)},${(b[1] - uy * (rb + 4)).toFixed(1)}`;
  };

  const rules = $derived(v?.rules ?? []);
  const ruleText = (r: { host?: string; path?: string; to: string }) => `${r.host ?? ''}${r.path ?? ''} → ${r.to}`;

  const hitPath = $derived.by((): [number, number][] | null => {
    if (!v) return null;
    const head: [number, number][] = ing ? [CLIENT, ING] : [CLIENT];
    if (v.fail === 'ingress') return head;
    if (!v.hit || !svcs[v.hit.svc]) return null;
    const s = svcPos(v.hit.svc);
    const out: [number, number][] = [...head, s];
    if (v.fail !== 'svc' && v.hit.pod !== undefined && svcs[v.hit.svc].pods[v.hit.pod]) out.push(podPos(v.hit.svc, v.hit.pod));
    return out;
  });
  const failAt = $derived<[number, number] | null>(!v?.fail ? null : v.fail === 'ingress' ? [ING[0] + 34, ING[1] - 34] : v.hit ? [svcPos(v.hit.svc)[0] + 30, svcPos(v.hit.svc)[1] - 30] : null);
  const flowKey = $derived(`${JSON.stringify(v?.hit)}/${v?.fail}/${scene.caption}`);
</script>

<svg viewBox="0 0 960 600" role="img" aria-label="A client reaches Pods through an Ingress and Services">
  <rect class="panel-bg" x="140" y="95" width="800" height="440" rx="20" />
  <text class="ptitle" x="162" y="124">CLUSTER</text>

  {#if v}
    <rect class="panel-bg" x="650" y="135" width="270" height="385" rx="16" />
    <text class="ptitle" x="670" y="162">PODS</text>

    {#each svcs as s, i}
      {#each s.pods as _p, j}<path class={['link', { dim: _p.state !== 'running' }]} d={line(svcPos(i), podPos(i, j), R_SVC, R_POD)} />{/each}
      {#if ing}<path class="link" d={line(ING, svcPos(i), R_ING, R_SVC)} />
      {:else}<path class="link" d={line(CLIENT, svcPos(i), 28, R_SVC)} />{/if}
    {/each}
    {#if ing}<path class="link" d={line(CLIENT, ING, 28, R_ING)} />{/if}

    <Hex id="client" x={CLIENT[0]} y={CLIENT[1]} r={28} icon="client" label={v.client.label} />
    {#if v.calls}<text class="wl-sub ing-calls" x="150" y={CLIENT[1] - 60}>{v.calls}</text>{/if}

    {#if ing}
      <Hex id="ingress" x={ING[0]} y={ING[1]} r={R_ING} icon="cloud" label="Ingress {ing.name}" ghost={!ing.controller} />
      <text class={['ing-note', { bad: !ing.controller }]} x={ING[0]} y={ING[1] + R_ING + 36}>{ing.controller ? `controller: ${ing.ctrlName ?? 'nginx'}` : 'no controller running'}</text>
      {#each rules as r, i}
        <text class={['ing-rule', { hit: r.hit, bad: r.bad }]} x={ING[0]} y={ING[1] + R_ING + 62 + i * 20}>{ruleText(r)}</text>
      {/each}
      {#if ing.tls}
        <g class="ing-tls"><rect x={ING[0] - 72} y={ING[1] - 84} width="144" height="24" rx="12" /><text x={ING[0]} y={ING[1] - 67}>HTTPS · {ing.tls}</text></g>
      {/if}
    {/if}

    {#each svcs as s, i (i)}
      <Hex id="svc-{i}" x={svcPos(i)[0]} y={svcPos(i)[1]} r={R_SVC} icon="service" label="Service {s.name}" />
      {#if s.tag}<text class="wl-sub" x={svcPos(i)[0]} y={svcPos(i)[1] + R_SVC + 36}>{s.tag}</text>{/if}
      {#if s.pods.length === 0}<text class="ing-note bad" x="785" y={svcPos(i)[1] + 4}>no ready Pods</text>{/if}
      {#each s.pods as p, j (j)}
        <g class={['pod-fx', p.state]}>
          <Hex id="pod-{i}-{j}" x={podPos(i, j)[0]} y={podPos(i, j)[1]} r={R_POD} icon="pod" label="" pod ghost={p.state === 'pending' || p.state === 'notready'} soft={p.state === 'terminating'} />
          <text class="pl-name" x={podPos(i, j)[0] + 38} y={podPos(i, j)[1] - 2}>{p.name}</text>
          {#if p.sub}<text class="pl-sub" x={podPos(i, j)[0] + 38} y={podPos(i, j)[1] + 15}>{p.sub}</text>{/if}
        </g>
      {/each}
    {/each}

    {#if hitPath && hitPath.length > 1}
      {#key flowKey}<Flow path={hitPath} once ms={Math.min(2200, (scene.frameMs ?? 2800) * 0.62)} />{/key}
    {/if}
    {#if failAt}
      <circle class="wl-bad" cx={failAt[0]} cy={failAt[1]} r="12" /><text class="wl-badx" x={failAt[0]} y={failAt[1] + 5}>✕</text>
      {#if v.failText}<text class="ing-fail" x={failAt[0] + 20} y={failAt[1] + 5}>{v.failText}</text>{/if}
    {/if}
  {/if}
  {#if scene.caption}<text class="wl-cap" x="480" y="570">{scene.caption}</text>{/if}
</svg>
