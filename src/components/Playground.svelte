<script lang="ts">
  import type { RolloutParams, RolloutStats } from '../lib/rollout';

  let { pg = $bindable(), stats, onreplay }: { pg: RolloutParams; stats: RolloutStats; onreplay: () => void } = $props();
  const low = $derived(pg.replicas - pg.maxUnavailable);
  const high = $derived(pg.replicas + (stats.adjusted ? 1 : pg.maxSurge));
</script>

<div class="pg">
  <h3>Playground: change the rules, watch the update</h3>

  <label class="pg-row">
    <span>Desired replicas</span><output>{pg.replicas}</output>
    <input type="range" min="1" max="6" step="1" bind:value={pg.replicas} />
    <small>How many Pods the Deployment wants running.</small>
  </label>
  <label class="pg-row">
    <span>maxSurge</span><output>{pg.maxSurge}</output>
    <input type="range" min="0" max="3" step="1" bind:value={pg.maxSurge} />
    <small>How many extra Pods may exist above the desired count while updating.</small>
  </label>
  <label class="pg-row">
    <span>maxUnavailable</span><output>{pg.maxUnavailable}</output>
    <input type="range" min="0" max="3" step="1" bind:value={pg.maxUnavailable} />
    <small>How many Pods may be missing (not ready) below the desired count.</small>
  </label>
  <label class="pg-row">
    <span>Pod start-up time</span><output>{pg.startTicks === 1 ? 'fast' : pg.startTicks === 2 ? 'normal' : 'slow'}</output>
    <input type="range" min="1" max="3" step="1" bind:value={pg.startTicks} />
  </label>
  <label class="pg-check"><input type="checkbox" bind:checked={pg.broken} /> The new version is broken (it crashes on start)</label>

  {#if stats.adjusted}
    <p class="pg-note warn"><b>Both limits are 0.</b> Kubernetes rejects that, because the update could never move. The model uses maxSurge 1 instead.</p>
  {/if}

  <div class="pg-stats">
    <div><small>Most Pods at once</small><b>{stats.peakPods}</b></div>
    <div><small>Fewest ready</small><b>{stats.minReady}</b></div>
  </div>
  <p class="pg-note">The update keeps between <b>{low}</b> and <b>{high}</b> Pods in play:
    desired {pg.replicas} + maxSurge gives the ceiling, desired − maxUnavailable gives the floor.</p>
  {#if stats.stalled}
    <p class="pg-note bad"><b>The update stalls.</b> A broken Pod never becomes ready, so Kubernetes stops removing old Pods once the floor is reached. The rest keep serving users.</p>
  {/if}

  <div class="pg-btns"><button class="btn" onclick={onreplay}>↻ Replay</button><button class="btn" onclick={() => { pg.replicas = 3; pg.maxSurge = 1; pg.maxUnavailable = 0; pg.startTicks = 2; pg.broken = false; }}>Reset to defaults</button></div>
</div>
