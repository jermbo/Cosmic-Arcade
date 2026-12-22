<!-- The logo: the word, with a pebble for the dot of each i. The two dots take turns to flip (the title's clock calls flip()). -->
<script lang="ts">
	import type { Side } from '../core/rules.ts';
	import Stone from './Stone.svelte';

	let flipped = $state(false);

	/** Swaps the two dots. */
	export function flip() {
		flipped = !flipped;
	}
</script>

{#snippet dot(side: Side)}<span class="logo-i">ı<Stone {side} className="logo-dot" /></span>{/snippet}

<h1 class="logo" aria-label="Flippity">
	<span aria-hidden="true">Fl{@render dot(flipped ? 2 : 1)}pp{@render dot(flipped ? 1 : 2)}ty</span>
</h1>
