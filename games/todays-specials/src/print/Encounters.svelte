<script lang="ts">
	// Exploration cards, one block for each rank: the scene, both ways to meet it and its question.
	import type { Suit } from '../core/deck.ts';
	import { TABLES } from '../core/tables.ts';
	import SuitMark from '../ui/SuitMark.svelte';

	let { id, suits, from, to }: { id: 'exploreRed' | 'exploreBlack'; suits: [Suit, Suit]; from: number; to: number } = $props();
</script>

<ol class="meets">
	{#each TABLES[id].rows.slice(from, to) as [rank, scene, first, second, ask] (rank)}
		<li>
			<span class="rank">{rank}</span>
			<p class="scene-text">{scene}</p>
			{#each [first, second] as text, i (i)}
				<p class="way"><SuitMark suit={suits[i]} /><span>{text}</span></p>
			{/each}
			<p class="question">{ask}</p>
		</li>
	{/each}
</ol>
