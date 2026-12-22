<script lang="ts">
	// A playing card lying on the page.
	import type { Suit } from '../core/deck.ts';
	import { RANKS } from '../core/deck.ts';
	import SuitMark from '../ui/SuitMark.svelte';

	let { suit, rank, style }: { suit: Suit; rank: number; style: string } = $props();
</script>

<span class="loose {suit === 'H' || suit === 'D' ? 'red' : 'black'}" {style} aria-hidden="true"><b>{RANKS[rank]}</b><SuitMark {suit} /></span>
