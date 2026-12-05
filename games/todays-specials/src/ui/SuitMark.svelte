<script lang="ts" module>
	import type { Suit } from '../core/deck.ts';

	const SUIT_PATH: Record<Suit, string> = {
		H: 'M50 90C22 68 6 51 6 31 6 17 17 8 29 8c10 0 17 6 21 14 4-8 11-14 21-14 12 0 23 9 23 23 0 20-16 37-44 59Z',
		D: 'M50 3C62 22 74 36 89 50 74 64 62 78 50 97 38 78 26 64 11 50 26 36 38 22 50 3Z',
		S: 'M50 4c12 20 44 36 44 58 0 13-9 22-21 22-8 0-15-4-19-10 1 11 5 17 12 22H34c7-5 11-11 12-22-4 6-11 10-19 10C15 84 6 75 6 62 6 40 38 24 50 4Z',
		C: 'M50 5a21 21 0 0 1 16 34 21 21 0 1 1-11 37c1 9 5 15 11 20H34c6-5 10-11 11-20a21 21 0 1 1-11-37A21 21 0 0 1 50 5Z',
	};
</script>

<script lang="ts">
	// Drawings in code, shared by the app and the printed book. Their styles are in art.css.
	let { suit }: { suit: Suit } = $props();
</script>

<svg class="suit {suit === 'H' || suit === 'D' ? 'red' : 'black'}" viewBox="0 0 100 100" aria-hidden="true"><path d={SUIT_PATH[suit]} /></svg>
