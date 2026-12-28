<script lang="ts">
  import type { Scene } from '../lib/types';
  import { TRI_STAGES } from '../lib/types';

  let { scene }: { scene: Scene } = $props();
  const v = $derived(scene.tri);

  // viewBox 960x600: the journey track on top, the debugging trail (up to four cards) below.
  const trackX = (i: number) => 110 + i * 148;
  const CARD_W = 200, CARD_H = 175, CARD_Y = 250, GAP = 26;
  const cardX = (i: number) => (960 - (4 * CARD_W + 3 * GAP)) / 2 + i * (CARD_W + GAP);
  const KIND = { symptom: 'SYMPTOM', check: 'CHECK', finding: 'FINDING', fix: 'FIX' } as const;
</script>

<svg viewBox="0 0 960 600" role="img" aria-label="How far the Pod got on its way to working, and the trail of checks that finds the cause">
  {#if v}
    {#each TRI_STAGES as label, i}
      {#if i > 0}<line class={['tr-line', { ok: v.stages[i - 1] === 'ok' && v.stages[i] !== 'todo' }]} x1={trackX(i - 1) + 24} y1="130" x2={trackX(i) - 24} y2="130" />{/if}
    {/each}
    {#each TRI_STAGES as label, i}
      <circle class={['tr-node', v.stages[i]]} cx={trackX(i)} cy="130" r="24" />
      <text class="tr-mark" x={trackX(i)} y="137">{v.stages[i] === 'ok' ? '✓' : v.stages[i] === 'fail' ? '✕' : i + 1}</text>
      <text class={['tr-lbl', { fail: v.stages[i] === 'fail' }]} x={trackX(i)} y="182">{label}</text>
    {/each}

    {#each v.cards as c, i (i)}
      {#if i > 0}<path class="tr-arrow" d="M{cardX(i - 1) + CARD_W + 3},{CARD_Y + CARD_H / 2} L{cardX(i) - 3},{CARD_Y + CARD_H / 2}" />{/if}
      <g class={['tr-card', c.kind, 'pod-fx']}>
        <rect x={cardX(i)} y={CARD_Y} width={CARD_W} height={CARD_H} rx="14" />
        <text class="tr-k" x={cardX(i) + 16} y={CARD_Y + 28}>{KIND[c.kind]}</text>
        <text class="tr-title" x={cardX(i) + 16} y={CARD_Y + 58}>{c.title}</text>
        {#each c.lines ?? [] as ln, j}<text class="tr-text" x={cardX(i) + 16} y={CARD_Y + 90 + j * 22}>{ln}</text>{/each}
      </g>
    {/each}
  {/if}
  {#if scene.caption}<text class="wl-cap" x="480" y="570">{scene.caption}</text>{/if}
</svg>
