<script lang="ts">
	import type { Card, Suit } from '../core/deck.ts';
	import { RANKS, SUITS, SUIT_NAME } from '../core/deck.ts';
	import Sheet from './Sheet.svelte';
	import SuitMark from './SuitMark.svelte';

	let { onPick, onClose }: { onPick: (card: Card) => void; onClose: () => void } = $props();
	let suit = $state<Suit | null>(null);
</script>

<Sheet title="Which card did you flip?" {onClose}>
	<div class="suits" role="group" aria-label="Suit">
		{#each SUITS as s (s)}
			<button type="button" class="btn" aria-pressed={suit === s} aria-label={SUIT_NAME[s]} onclick={() => (suit = s)}><SuitMark suit={s} /></button>
		{/each}
	</div>
	{#if suit}
		{@const picked = suit}
		<div class="ranks" role="group" aria-label="Rank">
			{#each RANKS as r, rank (r)}
				<button type="button" class="btn" onclick={() => onPick({ suit: picked, rank })}>{r}</button>
			{/each}
		</div>
	{:else}
		<p class="hint">Pick the suit first.</p>
	{/if}
</Sheet>
