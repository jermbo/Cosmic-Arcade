<!-- The first 2048 of a game. -->
<script lang="ts">
	import type { TileSet } from '../app/tiles.ts';
	import MiniTile from './MiniTile.svelte';
	import Sheet from './Sheet.svelte';

	let { set, onClose }: { set: TileSet; onClose: () => void } = $props();
	const paper = Array.from({ length: 26 }, (_, i) => i);
</script>

<div class="confetti" aria-hidden="true">
	{#each paper as i (i)}<i style:--i={i} style:--x={(i * 37) % 100} style:background={`var(--c${i % 10})`}></i>{/each}
</div>
<Sheet label="You made 2048" {onClose}>
	<div class="end-tile"><MiniTile value={2048} {set} /></div>
	<h2>You made 2048!</h2>
	<p class="muted">Next stop: 4096. It looks different up there.</p>
	<button type="button" class="btn primary wide" onclick={onClose}>Keep going</button>
</Sheet>
