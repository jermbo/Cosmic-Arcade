<script lang="ts">
	// The diner drops into the world of its location card, and a pencil sketches the place. Its motion is in motion.css.
	import { WORLDS } from '../data/worlds.ts';
	import Diner from './Diner.svelte';

	let { rank, sign, caption }: { rank: number; sign: string; caption: string } = $props();
</script>

<figure class="landing">
	<div class="world">
		<svg viewBox="0 0 400 300" aria-hidden="true">
			{#each WORLDS[rank] as d, i}
				<path {d} pathLength="1" style="--i: {i}" />
			{/each}
		</svg><div class="ship"><Diner {sign} /></div><span class="puff left" aria-hidden="true"></span><span class="puff right" aria-hidden="true"></span>
	</div>
	<figcaption>{caption}</figcaption>
</figure>
