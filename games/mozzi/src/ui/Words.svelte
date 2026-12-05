<!-- Draws hint text: tile names, numbers and colors become chips, so color is never the only cue. -->
<script lang="ts">
	import { cellName } from '../core/grid.ts';
	import type { Sentence } from '../core/words.ts';
	import { COLOR_NAMES } from '../core/words.ts';
	import Mini from './Mini.svelte';

	let { s, onCell }: { s: Sentence; onCell?: (cell: number) => void } = $props();
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
{#each s as t}{#if typeof t === 'string'}{t}{:else if t.t === 'cell'}<b class="chip chip-cell" onpointerenter={() => onCell?.(t.cell)}>{cellName(t.cell)}</b>{:else if t.t === 'num'}<b class="chip chip-num">{t.v + 1}</b>{:else if t.t === 'color'}<b class="chip chip-color"><Mini c={t.v} size={14} />{COLOR_NAMES[t.v]}</b>{:else if t.t === 'pair'}<b class="chip chip-pair"><Mini n={t.n} c={t.c} size={18} />{COLOR_NAMES[t.c]} {t.n + 1}</b>{/if}{/each}
