<script lang="ts">
  let { label, items, cur, isSeen, onpick }: {
    label: string; items: string[]; cur: number; isSeen: (i: number) => boolean; onpick: (i: number) => void;
  } = $props();
</script>

<div class="strip">
  <span class="lbl">{label}</span>
  {#each items as t, i}
    <button class={['pip', { on: i === cur, seen: i !== cur && isSeen(i) }]} aria-label="{i + 1}. {t}" aria-current={i === cur ? 'step' : undefined} onclick={() => onpick(i)}>
      <span>{i + 1}. {t}</span>
    </button>
  {/each}
</div>
