<script module lang="ts">
	/** Stays when the player looks at the plan and comes back. */
	let from = $state(0);
	let cut = $state(0);
</script>

<script lang="ts">
	// The base from one side, with a cut that goes into it.
	import type { Grid } from '../../engine/grid.ts';
	import { depthFrom, paintSide, SIDE_NAMES } from '../../map/side-painter.ts';
	import { look } from '../../state/look.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { count } from '../words.ts';
	import Segments from './Segments.svelte';
	import Stepper from './Stepper.svelte';

	const { grid, layer, marked }: { grid: Grid; layer: number | null; marked: ReadonlySet<number> } = $props();

	let canvas = $state<HTMLCanvasElement | null>(null);
	let width = $state(0);
	let height = $state(0);
	let hasFont = $state(false);
	const depth = $derived(depthFrom(grid, from));
	const cutNow = $derived(Math.min(cut, depth - 1));

	void document.fonts.load('700 16px "Saira Condensed"').then(() => (hasFont = true));

	$effect(() => {
		void hasFont;
		const context = canvas?.getContext('2d');
		if (!canvas || !context || !width || !height) return;
		const ratio = Math.min(2, devicePixelRatio);
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(height * ratio);
		context.setTransform(ratio, 0, 0, ratio, 0, 0);
		paintSide(context, width, height, { grid, stage: 'first', materials: settings.data.materials, palette: look.palette, from, cut: cutNow, layer, marked });
	});

	function lookFrom(side: number) {
		from = side;
		cut = 0;
	}
</script>

<div class="sides">
	<div class="sides__paper" bind:clientWidth={width} bind:clientHeight={height}>
		<canvas bind:this={canvas} aria-label="The {SIDE_NAMES[from].toLowerCase()} of the base, with {count(cutNow, 'block')} cut off."></canvas>
	</div>
	<div class="sides__controls">
		<Segments label="Side" value={from} options={SIDE_NAMES.map((label, value) => ({ value, label }))} choose={lookFrom} />
		<Stepper label="Cut in" value={cutNow} less={() => (cut = cutNow - 1)} more={() => (cut = cutNow + 1)} canLess={cutNow > 0} canMore={cutNow < depth - 1} />
	</div>
</div>

<style>
	/* The first row is for the switch of the views. */
	.sides {
		display: grid;
		grid-template-rows: 3.6rem minmax(0, 1fr) auto;
		height: 100%;
		background: var(--sky);
	}

	.sides__paper {
		position: relative;
		grid-row: 2;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.sides__controls {
		grid-row: 3;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		padding: 0.3rem 0.6rem 0.6rem;
	}
</style>
