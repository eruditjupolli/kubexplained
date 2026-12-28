<script lang="ts">
  import Hex from './Hex.svelte';
  import { hexPoints } from '../lib/layout';
  import type { PodState, Scene } from '../lib/types';

  let { scene, cap }: { scene: Scene; cap?: number } = $props();
  const rows = $derived(scene.rows ?? []);
  const dep = $derived(scene.deploy);
  const dim = (id: 'deploy' | 'old' | 'new') => !!scene.hl && !scene.hl.includes(id);
  const SUFFIX = { old: ['4xk2p', '9tq7m', 'b2n8c', 'h3v6j', 'd7r5w'], new: ['m2x9q', 't8w5z', 'k6c3f', 'p9s4v', 'r1y7n'] } as const;
  const R = 26, PY = 345;
  const cx = (i: number) => (rows.length === 1 ? 480 : i === 0 ? 250 : 710);
  const pw = (i: number) => (rows.length === 1 ? 600 : 440);
  // `cap` keeps slot positions fixed while an animation adds and removes Pods.
  const slots = (i: number) => Math.max(cap ?? 0, rows[i].want, rows[i].pods.length);
  const sp = (i: number) => Math.min(84, (pw(i) - 64) / slots(i));
  const px = (i: number, k: number) => cx(i) + (k - (slots(i) - 1) / 2) * sp(i);
  const ready = (i: number) => rows[i].pods.filter(p => p === 'running').length;
</script>

<svg viewBox="0 0 960 600" role="img" aria-label="A Deployment, the ReplicaSets it owns, and their Pods">
  {#if dep}
    {#each rows as _r, i}
      <path class={['link', { dim: dim(rows[i].id) }]} d="M480,172 L{cx(i)},185" />
    {/each}
    <Hex id="deploy" x={480} y={80} r={34} icon="deploy" label="Deployment {dep.name}" dim={dim('deploy')} focus={!!scene.hl?.includes('deploy')} />
    <text class="wl-sub" x={480} y={160}>image {dep.image} · replicas {dep.replicas}</text>
  {/if}

  {#each rows as row, i (row.id)}
    <g class={['wl-rs', { dim: dim(row.id) }]}>
      <rect class="panel-bg" x={cx(i) - pw(i) / 2} y="185" width={pw(i)} height="340" rx="18" />
      <text class="ptitle" x={cx(i) - pw(i) / 2 + 22} y="216">{row.kind === 'bare' ? 'BARE PODS · NO OWNER' : `REPLICASET ${row.name.toUpperCase()}`}</text>
      <text class="wl-sub left" x={cx(i) - pw(i) / 2 + 22} y="238">image {row.image}</text>
      {#each Array.from({ length: slots(i) }, (_s, k) => k) as k}
        {#if row.pods[k]}
          <g class={['pod-fx', row.pods[k]]}>{@render pod(row.pods[k], i, k, row.id)}</g>
        {:else if k < row.want}
          <polygon class="wl-slot" points={hexPoints(px(i, k), PY, R)} />
          <text class="lbl dimtxt" x={px(i, k)} y={PY + R + 17}>missing</text>
        {/if}
      {/each}
      <text class="wl-count" x={cx(i)} y="490">{row.kind === 'bare' ? `${ready(i)} running · wanted ${row.want}` : `${ready(i)} of ${row.want} ready`}</text>
    </g>
  {/each}
  {#if scene.caption}<text class="wl-cap" x="480" y="568">{scene.caption}</text>{/if}
</svg>

{#snippet pod(st: PodState, i: number, k: number, rid: string)}
  <Hex id="{rid}-{k}" x={px(i, k)} y={PY} r={R} icon="pod" label={st === 'terminating' ? 'stopping…' : SUFFIX[rid as 'old' | 'new'][k]} pod
    ghost={st === 'pending' || st === 'crashing'} soft={st === 'terminating'} />
  {#if st === 'crashing'}
    <circle class="wl-bad" cx={px(i, k) + R - 4} cy={PY - R + 6} r="9" />
    <text class="wl-badx" x={px(i, k) + R - 4} y={PY - R + 10}>!</text>
  {/if}
{/snippet}
