<script lang="ts">
	// A block or fitting as a small 3D picture, turned as it goes on the plot.
	import { FITTINGS } from '../../config/blocks.ts';
	import { block, fittingOf, isBlock, isThing, lastMaterial } from '../../engine/cell.ts';
	import { drawShape } from '../../map/shape-picture.ts';
	import { settings } from '../../state/settings.svelte.ts';

	const { cell, size = 28 }: { cell: number; size?: number } = $props();
	const EARTH = '#a98658';
	let canvas = $state<HTMLCanvasElement | null>(null);

	$effect(() => {
		const context = canvas?.getContext('2d');
		if (!canvas || !context) return;
		const ratio = Math.min(2, devicePixelRatio);
		canvas.width = canvas.height = size * ratio;
		context.scale(ratio, ratio);
		const color = !isThing(cell) ? EARTH : isBlock(cell) ? settings.data.materials[lastMaterial(cell)].color : FITTINGS[fittingOf(cell)].color;
		drawShape(context, isThing(cell) ? cell : block(0), size, color);
	});
</script>

<canvas class="shape-icon" bind:this={canvas} style:width="{size}px" style:height="{size}px" aria-hidden="true"></canvas>

<style>
	.shape-icon {
		flex: none;
	}
</style>
