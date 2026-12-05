<script lang="ts">
	import type { Card } from '../core/deck.ts';
	import CardFace from './CardFace.svelte';

	let { card, small }: { card: Card; small?: boolean } = $props();
</script>

<!-- A new card is a new element, so its toss plays from the start. -->
{#key card.suit + card.rank}
	<CardFace {card} {small} />
{/key}
