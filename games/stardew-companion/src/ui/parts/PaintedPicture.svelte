<script lang="ts">
	import { GRID } from '../../art/painter.ts';
	import type { Shape } from '../../art/painter.ts';

	/** `own` is the address of the player's own image. It wins over the painted shapes. */
	let { shapes, own, size }: { shapes: Shape[]; own?: string; size: string } = $props();
</script>

<!-- Always next to a name, so a screen reader can skip it. -->
{#if own}
	<img class="picture" src={own} alt="" style:--size={size} />
{:else}
	<svg class="picture" viewBox="0 0 {GRID} {GRID}" shape-rendering="crispEdges" aria-hidden="true" style:--size={size}>
		{#each shapes as { color, path } (color)}<path d={path} fill={color} />{/each}
	</svg>
{/if}

<style>
	.picture {
		flex: none;
		display: block;
		width: var(--size);
		height: var(--size);
		object-fit: contain;
		image-rendering: pixelated;
	}
</style>
