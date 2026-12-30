<script lang="ts">
  import type { Scene, LifeCell } from '../lib/types';
  import { LIFE_COLUMNS } from '../lib/types';

  let { scene }: { scene: Scene } = $props();
  const v = $derived(scene.life);

  // viewBox 960x600: one row per thing that changes over time, one column per tick.
  const X0 = 250, DX = 56, W = 44, H = 40;
  const col = (i: number) => X0 + i * DX;
  const LABEL: Record<string, [string, string]> = {
    container: ['Container', 'what the kubelet runs'],
    startup: ['Startup probe', 'has it finished booting?'],
    readiness: ['Readiness probe', 'can it take requests?'],
    liveness: ['Liveness probe', 'is it still alive?'],
    traffic: ['Traffic', 'requests from the Service'],
  };
  const rows = $derived<('container' | 'startup' | 'readiness' | 'liveness' | 'traffic')[]>(['container', ...(v?.rows ?? ['startup', 'readiness', 'liveness']), 'traffic']);
  const y = (r: number) => 150 + r * 64;
  const GLYPH: Partial<Record<LifeCell, string>> = { ok: '✓', fail: '✕', drop: '✕', restart: '↻', start: '…', stop: '■', run: '▶', on: '→', off: '–', skip: '' };
  // The last filled column: where "now" is.
  const lastFilled = (cells: LifeCell[]) => cells.reduce((n, c, i) => (c !== '' ? i : n), -1);
  const now = $derived(v ? Math.max(-1, ...rows.map(r => lastFilled(v[r]))) : -1);
  const cell = (r: (typeof rows)[number], i: number): LifeCell => v?.[r][i] ?? '';
</script>

<svg viewBox="0 0 960 600" role="img" aria-label="A timeline of a container, its probes and the traffic it receives">
  {#if v}
    <text class="lf-axis" x={X0} y="118">TIME →</text>
    {#each rows as r, ri}
      <text class="lf-row" x="40" y={y(ri) + 18}>{LABEL[r][0]}</text>
      <text class="lf-sub" x="40" y={y(ri) + 34}>{LABEL[r][1]}</text>
      {#each Array.from({ length: LIFE_COLUMNS }, (_, i) => i) as i}
        {#if cell(r, i) === ''}<rect class="lf-bg" x={col(i)} y={y(ri)} width={W} height={H} rx="8" />
        {:else}
          <g class="pod-fx"><rect class={['lf-cell', cell(r, i)]} x={col(i)} y={y(ri)} width={W} height={H} rx="8" />
            {#if GLYPH[cell(r, i)]}<text class="lf-glyph" x={col(i) + W / 2} y={y(ri) + 25}>{GLYPH[cell(r, i)]}</text>{/if}</g>
        {/if}
      {/each}
    {/each}
    {#if now >= 0}<rect class="lf-now" x={col(now) - 5} y="136" width={W + 10} height={y(rows.length - 1) + H - 126} rx="12" fill="none" />{/if}
    {#if v.note}<text class="lf-note" x="480" y="528">{v.note}</text>{/if}
  {/if}
  {#if scene.caption}<text class="wl-cap" x="480" y="570">{scene.caption}</text>{/if}
</svg>
