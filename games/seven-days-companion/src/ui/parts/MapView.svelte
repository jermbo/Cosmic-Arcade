<script lang="ts">
	// The 2D plan. It draws the picture it gets, and passes taps and drags on.
	import type { Snippet } from 'svelte';
	import { MapCamera } from '../../map/map-camera.ts';
	import type { PlanBox, Place } from '../../map/map-camera.ts';
	import { listenToMap } from '../../map/map-input.ts';
	import type { MapHandlers } from '../../map/map-input.ts';
	import { paintMap } from '../../map/map-painter.ts';
	import type { MapPicture } from '../../map/map-painter.ts';
	import Icon from './Icon.svelte';

	interface Props {
		picture: MapPicture;
		/** Give one that lives longer than this view, and the zoom stays when the view comes back. */
		camera?: MapCamera;
		label: string;
		turn?: number;
		/** When this changes, the plan shows this part as large as it can. */
		focus?: PlanBox | null;
		/** Pixels at the top that buttons cover. */
		roomOnTop?: number;
		tap: (place: Place) => void;
		draw?: Pick<MapHandlers, 'press' | 'drag' | 'release'>;
		hover?: (place: Place | null) => void;
		children?: Snippet;
	}
	const { picture, camera = new MapCamera(), label, turn = 0, focus = null, roomOnTop = 0, tap, draw, hover, children }: Props = $props();

	let canvas = $state<HTMLCanvasElement | null>(null);
	let width = $state(0);
	let height = $state(0);
	let moves = $state(0);
	let frame = 0;

	$effect(() => {
		if (!canvas) return;
		return listenToMap(canvas, camera, {
			canDraw: () => Boolean(draw),
			press: (place, isErasing, keys) => draw?.press(place, isErasing, keys),
			drag: (place, keys) => draw?.drag(place, keys),
			release: () => draw?.release(),
			tap: (place) => tap(place),
			hover: (place) => hover?.(place),
			moved: () => moves++,
		});
	});

	$effect(() => {
		camera.setCanvas(width, height, roomOnTop);
		camera.setPlot(picture.grid.size, turn);
		void moves;
		void picture;
		drawSoon();
	});

	$effect(() => {
		if (!focus) return;
		camera.fitTo(focus);
		drawSoon();
	});

	// The numbers on the plan use a web font. Without this, the first picture has the wrong one.
	void document.fonts.load('700 16px "Saira Condensed"').then(drawSoon);

	function drawSoon() {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(drawNow);
	}

	function drawNow() {
		const context = canvas?.getContext('2d');
		if (!canvas || !context || !width || !height) return;
		const ratio = Math.min(2, devicePixelRatio);
		if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
			canvas.width = Math.round(width * ratio);
			canvas.height = Math.round(height * ratio);
		}
		context.setTransform(ratio, 0, 0, ratio, 0, 0);
		paintMap(context, camera, picture);
	}

	function zoom(factor: number) {
		camera.zoom(factor);
		moves++;
	}

	function fit() {
		if (focus) camera.fitTo(focus);
		else camera.fit();
		moves++;
	}
</script>

<div class="map" bind:clientWidth={width} bind:clientHeight={height}>
	<canvas class={['map__canvas', draw && 'map__canvas--draws']} bind:this={canvas} aria-label={label}></canvas>
	<div class={['map__zoom', focus && 'map__zoom--right']}>
		<button class="btn btn--icon map__step" onclick={() => zoom(1.4)} aria-label="Zoom in"><Icon name="plus" /></button>
		<button class="btn btn--icon map__step" onclick={() => zoom(1 / 1.4)} aria-label="Zoom out"><Icon name="minus" /></button>
		<button class="btn btn--icon" onclick={fit} aria-label={focus ? 'Show the whole step' : 'Show the whole plot'}><Icon name="fit" /></button>
	</div>
	{@render children?.()}
</div>

<style>
	.map {
		container: map / size;
		position: relative;
		height: 100%;
		background: var(--page);
		overflow: hidden;
	}

	.map__canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		touch-action: none;
	}

	.map__canvas--draws {
		cursor: crosshair;
	}

	.map__zoom {
		position: absolute;
		left: 0.5rem;
		bottom: 0.6rem;
		display: grid;
		gap: 0.4rem;
	}

	.map__zoom--right {
		left: auto;
		right: 0.6rem;
	}

	/* No room: two fingers still zoom. */
	@container map (height < 21rem) {
		.map__step {
			display: none;
		}
	}
</style>
