<script lang="ts">
  import Hex from './Hex.svelte';
  import Flow from './Flow.svelte';
  import type { Scene, SchedNode } from '../lib/types';

  let { scene }: { scene: Scene } = $props();
  const v = $derived(scene.sched);
  const nodes = $derived(v?.nodes ?? []);
  const pod = $derived(v?.pod);

  // Fixed layout (viewBox 960x600): the Pod above, up to three node cards below.
  const CARD_W = 280, CARD_Y = 235, CARD_H = 290, BAR_X = 18, BAR_W = 244;
  const cardX = (i: number) => (960 - (nodes.length * CARD_W + (nodes.length - 1) * 20)) / 2 + i * (CARD_W + 20);
  const barY = (k: 'cpu' | 'mem') => CARD_Y + (k === 'cpu' ? 112 : 186);

  type Kind = 'cpu' | 'mem';
  /** Segments for the pods on a node: x offset and width inside the bar, proportional to what they reserved. */
  const segs = (n: SchedNode, k: Kind) => {
    let x = 0;
    return n.pods.map(p => { const w = (p[k] / n[k]) * BAR_W; const s = { p, x, w }; x += w; return s; });
  };
  const used = (n: SchedNode, k: Kind) => n.pods.reduce((s, p) => s + p[k], 0);
  const fmt = (n: number, k: Kind) => (k === 'cpu' ? `${n}m` : `${n}Mi`);

  const hitPath = $derived<[number, number][] | null>(v && v.to !== undefined && nodes[v.to] ? [[95, 205], [cardX(v.to) + CARD_W / 2, 205], [cardX(v.to) + CARD_W / 2, CARD_Y + 14]] : null);
  const stateText = { pending: 'Pending', placed: 'Scheduled', running: 'Running', oom: 'OOMKilled', throttled: 'Running · throttled' } as const;
  const flowKey = $derived(`${v?.to}/${scene.caption}`);
</script>

<svg viewBox="0 0 960 600" role="img" aria-label="The scheduler places a Pod on one of the nodes, based on what the Pod requests and what each node has free">
  {#if v}
    {#if pod}
      <g class={['pod-fx', pod.state === 'pending' ? 'pending' : 'running']}>
        <Hex id="sd-pod" x={95} y={135} r={30} icon="pod" label={pod.name} pod ghost={pod.state === 'pending'} />
      </g>
      {#if pod.req}<text class="cfg-row" x="145" y="112">{pod.req}</text>{/if}
      {#if pod.extra}<text class="sd-taint" x="145" y="132">{pod.extra}</text>{/if}
      <g class={['sd-state', pod.state]}><rect x="145" y="144" width="150" height="24" rx="12" /><text x="220" y="161">{stateText[pod.state]}</text></g>
      {#each pod.meters ?? [] as m, i}
        <text class="sd-h" x="540" y={102 + i * 46}>{m.label.toUpperCase()}</text>
        <rect class="sd-bar" x="540" y={110 + i * 46} width="260" height="14" rx="7" />
        <rect class={['sd-meter-fill', { over: m.over }]} x="540" y={110 + i * 46} width={Math.min(260, (m.use / m.limit) * 260)} height="14" rx="7" />
        <text class={['sd-num', { full: m.over }]} x="812" y={122 + i * 46}>{m.use} / {m.limit}{m.unit}</text>
      {/each}
      {#if v.fail}<circle class="wl-bad" cx="128" cy="108" r="12" /><text class="wl-badx" x="128" y="113">✕</text>{/if}
    {/if}

    {#each nodes as n, i}
      <g>
        <rect class={['panel-bg', 'sd-node', { picked: v.to === i && v.fail !== true }]} x={cardX(i)} y={CARD_Y} width={CARD_W} height={CARD_H} rx="16" />
        <text class="cfg-name" x={cardX(i) + BAR_X} y={CARD_Y + 30}>{n.name}</text>
        {#if n.labels}<text class="wl-sub left" x={cardX(i) + BAR_X} y={CARD_Y + 52}>{n.labels}</text>{/if}
        {#if n.taint}<text class="sd-taint" x={cardX(i) + BAR_X} y={CARD_Y + 72}>taint {n.taint}</text>{/if}
        {#each ['cpu', 'mem'] as const as k}
          <text class="sd-h" x={cardX(i) + BAR_X} y={barY(k) - 8}>{k === 'cpu' ? 'CPU' : 'MEMORY'}</text>
          <rect class="sd-bar" x={cardX(i) + BAR_X} y={barY(k)} width={BAR_W} height="26" rx="6" />
          {#each segs(n, k) as s}
            <rect class={['sd-seg', { new: s.p.new, oom: s.p.state === 'oom' }]} x={cardX(i) + BAR_X + s.x + 1} y={barY(k) + 1} width={Math.max(2, s.w - 2)} height="24" rx="5" />
            {#if s.w > 52}<text class="sd-seg-t" x={cardX(i) + BAR_X + s.x + s.w / 2} y={barY(k) + 17}>{s.p.name}</text>{/if}
          {/each}
          <text class={['sd-num', { full: used(n, k) >= n[k] }]} x={cardX(i) + BAR_X} y={barY(k) + 46}>{fmt(used(n, k), k)} reserved of {fmt(n[k], k)}</text>
        {/each}
        {#if n.verdict}
          <g class={['sd-verdict', n.verdict.ok ? 'ok' : 'no']}>
            <rect x={cardX(i) + 20} y={CARD_Y + CARD_H - 44} width={CARD_W - 40} height="28" rx="14" />
            <text x={cardX(i) + CARD_W / 2} y={CARD_Y + CARD_H - 25}>{n.verdict.ok ? '✓' : '✕'} {n.verdict.text}</text>
          </g>
        {/if}
      </g>
    {/each}

    {#if hitPath}{#key flowKey}<Flow path={hitPath} once ms={Math.min(2200, (scene.frameMs ?? 2800) * 0.62)} />{/key}{/if}
  {/if}
  {#if scene.caption}<text class="wl-cap" x="480" y="570">{scene.caption}</text>{/if}
</svg>
