<script lang="ts" module>
	import type { Suit } from '../core/deck.ts';

	const SUIT_OF: Record<string, Suit> = { '♥': 'H', '♦': 'D', '♣': 'C', '♠': 'S' };
	const SUIT_WORD: Record<Suit, string> = { H: 'Hearts', D: 'Diamonds', C: 'Clubs', S: 'Spades' };
</script>

<script lang="ts">
	// One line of rulebook text. Card suits are drawn, so no device turns them into emoji.
	import { spans } from '../core/rulebook.ts';
	import SuitMark from './SuitMark.svelte';

	let { text }: { text: string } = $props();
</script>

<!-- The name is read aloud; the mark is only for the eye. -->
{#snippet withSuits(words: string)}{#each words.split(/([♥♦♣♠])/) as part, i (i)}{#if SUIT_OF[part]}<span class="in-suit"><SuitMark suit={SUIT_OF[part]} /><span class="said">{`${SUIT_WORD[SUIT_OF[part]]} `}</span></span>{:else}{part}{/if}{/each}{/snippet}

{#each spans(text) as span, i (i)}{#if span.bold}<strong>{@render withSuits(span.text)}</strong>{:else if span.italic}<em>{@render withSuits(span.text)}</em>{:else}<span>{@render withSuits(span.text)}</span>{/if}{/each}
