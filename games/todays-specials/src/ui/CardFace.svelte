<script lang="ts">
	import { untrack } from 'svelte';
	import type { Card } from '../core/deck.ts';
	import { cardName, isRed, rankLabel } from '../core/deck.ts';
	import { isFresh } from './cards.svelte.ts';
	import SuitMark from './SuitMark.svelte';

	let { card, small }: { card: Card; small?: boolean } = $props();
	// Decided once: a card that is only shown again (a saved session, the Menu) lies still.
	const toss = untrack(() => isFresh(card));
</script>

<div class="pcard {isRed(card) ? 'red' : 'black'}{small ? ' small' : ''}{toss ? ' toss' : ''}" role="img" aria-label={cardName(card)}><span class="corner">{rankLabel(card)}<SuitMark suit={card.suit} /></span><SuitMark suit={card.suit} />{#if toss}<span class="burst" aria-hidden="true">{#each Array.from({ length: 8 }, (_, i) => i) as i (i)}<i style="--turn: {i * 45}deg"></i>{/each}</span><span class="pcard-back" aria-hidden="true"></span>{/if}</div>
