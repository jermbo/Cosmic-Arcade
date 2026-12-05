<script lang="ts">
	import type { Stroke } from '../core/strokes.ts';
	import { drawStrokes } from '../core/strokes.ts';
	import { sizeCanvas } from './drawing.svelte.ts';

	let { strokes, label = 'The dish' }: { strokes: Stroke[]; label?: string } = $props();
	let canvas: HTMLCanvasElement;
	const lines = $derived(strokes);
	$effect(() => {
		drawStrokes(sizeCanvas(canvas), lines);
	});
</script>

<!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role -->
<canvas bind:this={canvas} class="paper" role="img" aria-label={label}></canvas>
