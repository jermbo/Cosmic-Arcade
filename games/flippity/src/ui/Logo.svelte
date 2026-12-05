<!-- The logo: the word, with a pebble for the dot of each i. The two dots take turns to flip. -->
<script lang="ts">
	import { every } from '@arcade/app-life';
	import type { Side } from '../core/rules.ts';
	import Stone from './Stone.svelte';

	let { calm }: { calm: boolean } = $props();
	let flip = $state(false);

	$effect(() => {
		if (calm) return;
		return every(2600, () => (flip = !flip));
	});
</script>

{#snippet dot(side: Side)}<span class="logo-i">ı<Stone {side} className="logo-dot" /></span>{/snippet}

<h1 class="logo" aria-label="Flippity">
	<span aria-hidden="true">Fl{@render dot(flip ? 2 : 1)}pp{@render dot(flip ? 1 : 2)}ty</span>
</h1>
