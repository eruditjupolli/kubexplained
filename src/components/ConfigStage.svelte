<script lang="ts">
  import Flow from './Flow.svelte';
  import type { CfgRow, Scene } from '../lib/types';

  let { scene }: { scene: Scene } = $props();
  const v = $derived(scene.cfg);
  const dim = (id: 'cm' | 'secret' | 'env' | 'files') => !!v?.dim?.includes(id);

  // Fixed layout (viewBox 960x600): source cards on the left, the Pod on the right.
  const CARD_X = 40, CARD_W = 300, POD_X = 440, POD_W = 480;
  const cardBox = (i: number, n: number) => (n === 1 ? { y: 150, h: 270 } : i === 0 ? { y: 105, h: 205 } : { y: 335, h: 205 });
  const box = (i: number) => cardBox(i, v?.sources.length ?? 1);
  const ENV_Y = 205, FILE_Y = 345;
  const rowY = (base: number, i: number) => base + 30 + i * 27;

  const flowPath = $derived.by(() => {
    if (!v?.flow) return null;
    const rows = v.flow === 'env' ? v.pod.env : v.pod.files;
    const from = rows.find(r => r.from)?.from;
    const i = v.sources.findIndex(s => s.id === from);
    if (i < 0) return null;
    const b = cardBox(i, v.sources.length);
    const targetY = (v.flow === 'env' ? ENV_Y : FILE_Y) + 18;
    return [[CARD_X + CARD_W, b.y + b.h / 2], [POD_X - 6, targetY], [POD_X + 30, targetY]] as [number, number][];
  });
  const mask = (s: string) => '•'.repeat(Math.min(10, Math.max(6, s.length)));
  const STATE = { running: 'Running', creating: 'ContainerCreating', error: 'CreateContainerConfigError', restarting: 'Restarting…' } as const;
  const rowText = (r: CfgRow, isEnv: boolean) => (r.missing ? `${r.k}${isEnv ? '=' : ' '}  missing` : `${r.k}${isEnv ? '=' : ': '}${r.masked ? mask(r.v) : r.v}`);
  const flowKey = $derived(`${v?.flow}/${scene.caption}`);
</script>

<svg viewBox="0 0 960 600" role="img" aria-label="ConfigMap and Secret objects feeding settings into a Pod">
  {#if v}
    {#each v.sources as s, i (s.id)}
      <g class={['cfg-card', s.kind === 'Secret' ? 'secret' : 'cm', { dim: dim(s.id) }]}>
        <rect class="panel-bg" x={CARD_X} y={box(i).y} width={CARD_W} height={box(i).h} rx="16" />
        <text class="ptitle" x={CARD_X + 20} y={box(i).y + 28}>{s.kind.toUpperCase()}</text>
        <text class="cfg-name" x={CARD_X + 20} y={box(i).y + 52}>{s.name}</text>
        {#each s.entries as e, k}
          <text class={['cfg-row', { chg: e.changed, bad: e.bad }]} x={CARD_X + 20} y={box(i).y + 86 + k * 27}>{e.k}: {e.masked ? mask(e.v) : e.v}</text>
        {/each}
      </g>
      <path class={['link', { dim: dim(s.id) }]} d="M{CARD_X + CARD_W + 4},{box(i).y + box(i).h / 2} L{POD_X - 6},{box(i).y + box(i).h / 2 < 320 ? ENV_Y + 18 : FILE_Y + 18}" />
    {/each}

    <rect class="panel-bg" x={POD_X} y="105" width={POD_W} height="435" rx="18" />
    <text class="ptitle" x={POD_X + 22} y="134">POD {v.pod.name.toUpperCase()}</text>
    <text class="wl-sub left" x={POD_X + 22} y="154">container image {v.pod.image}</text>
    <g class={['cfg-state', v.pod.state]}>
      <rect x={POD_X + POD_W - 214} y="118" width="192" height="26" rx="13" />
      <text x={POD_X + POD_W - 118} y="136">{STATE[v.pod.state]}</text>
    </g>

    <g class={{ dim: dim('env') }}>
      <text class="cfg-h" x={POD_X + 22} y={ENV_Y}>ENVIRONMENT VARIABLES</text>
      {#each v.pod.env as r, i (r.k)}
        <g class="pod-fx">
          <text class={['cfg-row', { stale: r.stale, bad: r.missing }]} x={POD_X + 22} y={rowY(ENV_Y, i)}>{rowText(r, true)}{r.stale ? '   ← old value' : ''}</text>
        </g>
      {/each}
      {#if !v.pod.env.length}<text class="cfg-empty" x={POD_X + 22} y={rowY(ENV_Y, 0)}>none yet</text>{/if}
    </g>

    <g class={{ dim: dim('files') }}>
      <text class="cfg-h" x={POD_X + 22} y={FILE_Y}>FILES {v.pod.mountDir ? `IN ${v.pod.mountDir}` : ''}</text>
      {#each v.pod.files as r, i (r.k)}
        <g class="pod-fx">
          <text class={['cfg-row', { stale: r.stale, bad: r.missing }]} x={POD_X + 22} y={rowY(FILE_Y, i)}>{rowText(r, false)}{r.stale ? '   ← old value' : ''}</text>
        </g>
      {/each}
      {#if !v.pod.files.length}<text class="cfg-empty" x={POD_X + 22} y={rowY(FILE_Y, 0)}>none yet</text>{/if}
    </g>

    {#if flowPath}{#key flowKey}<Flow path={flowPath} once ms={Math.min(1800, (scene.frameMs ?? 2800) * 0.55)} />{/key}{/if}
  {/if}
  {#if scene.caption}<text class="wl-cap" x="480" y="575">{scene.caption}</text>{/if}
</svg>
