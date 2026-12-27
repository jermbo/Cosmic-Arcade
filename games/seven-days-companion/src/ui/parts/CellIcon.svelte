<script lang="ts">
	// A block or fitting as it looks on the plan.
	import { FITTINGS, PLATE } from '../../config/blocks.ts';
	import { fittingOf, isBlock, isThing, lastMaterial, shapeOf } from '../../engine/cell.ts';
	import { drawSymbol } from '../../map/symbols.ts';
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
		context.fillStyle = !isThing(cell) ? EARTH : isBlock(cell) ? settings.data.materials[lastMaterial(cell)].color : FITTINGS[fittingOf(cell)].color;
		// A plate is only as thick as it looks on the plan.
		context.fillRect(0, 0, size, isBlock(cell) && shapeOf(cell) === PLATE ? size * 0.3 : size);
		if (isThing(cell)) drawSymbol(context, cell, 0, 0, size, 0);
	});
</script>

<canvas class="cell-icon" bind:this={canvas} style:width="{size}px" style:height="{size}px" aria-hidden="true"></canvas>

<style>
	.cell-icon {
		flex: none;
		border: 1.5px solid #14100f;
	}
</style>
