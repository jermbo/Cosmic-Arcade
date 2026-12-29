<script module lang="ts">
	import type { View } from '../../scene/base-scene.ts';

	/** The last camera of each base, so the angle stays when the view comes back. */
	const lastViews = new Map<string, View>();
</script>

<script lang="ts">
	// The 3D view of Build: the base, the live part with its handles, and the size of what the player draws.
	import { untrack } from 'svelte';
	import { BuildStage } from '../../scene/build-stage.ts';
	import type { ModelPicture } from '../../scene/base-scene.ts';
	import type { Grip } from '../../scene/live-marks.ts';
	import { actions } from '../../state/build/actions.svelte.ts';
	import { aiming } from '../../state/build/aim.svelte.ts';
	import { hand } from '../../state/build/hand.svelte.ts';
	import { holding } from '../../state/build/handles.svelte.ts';
	import { lines } from '../../state/build/lines.svelte.ts';
	import { hands } from '../../state/build/live.svelte.ts';
	import { pointer } from '../../state/build/pointer.svelte.ts';

	interface Props {
		picture: ModelPicture;
		/** The id of the base. Another base gets its own camera. */
		frameKey: string;
		/** Space is down, so a drag turns the view. */
		isLooking: boolean;
	}
	const { picture, frameKey, isLooking }: Props = $props();

	const BUILD_COLOR = '#c8f03c';
	const SELECT_COLOR = '#4db5ff';

	let canvas = $state<HTMLCanvasElement | null>(null);
	let width = $state(0);
	let height = $state(0);
	let stage = $state.raw<BuildStage | null>(null);
	let hasProblem = $state(false);
	let mouse = $state({ x: 0, y: 0 });
	let hovered = $state.raw<Grip | null>(null);
	let shownKey = '';

	const color = $derived(hand.tool === 'build' ? BUILD_COLOR : SELECT_COLOR);
	const label = $derived.by((): string => {
		if (hands.isDrawing) return actions.size;
		if (!hovered) return '';
		if (hovered.kind === 'plus') return 'Add a piece';
		if (hovered.kind === 'bend') return 'Move this bend';
		if (hovered.kind === 'lift') return 'Height';
		return hovered.isAdding ? 'Add a copy' : 'Size';
	});

	export const fit = () => stage?.base.frameBase(hands.grid);
	export const lookAt = (isFromAbove: boolean) => stage?.lookAt(isFromAbove);

	$effect(() => {
		if (!canvas) return;
		try {
			const made = new BuildStage(canvas, {
				...pointer,
				take: (grip, ray) => (grip.kind === 'bend' ? lines.takeBend(grip.at) : lines.startNextPiece(ray)),
				carry: (ray, { isShift }) => (lines.isPainting ? lines.paint(ray, isShift) : lines.dragBend(ray)),
				drop: (grip, hasMoved) => (grip.kind === 'bend' ? lines.dropBend(hasMoved, grip.at) : lines.dropPlus(hasMoved)),
				pull: (grip, by, isDone) => (grip.kind === 'face' ? actions.pull(grip.face, by, isDone) : lines.pullBend(by, isDone)),
				hover: (grip) => (hovered = grip),
				isLooking: () => isLooking || (hand.tool === 'look' && !lines.isAdding),
			});
			stage = made;
			return () => {
				if (shownKey) lastViews.set(shownKey, made.base.view);
				made.stop();
				stage = null;
				shownKey = '';
			};
		} catch {
			hasProblem = true;
		}
	});
	$effect(() => stage?.setSize(width, height));
	$effect(() => stage?.base.show(picture));
	$effect(() => {
		const made = stage;
		const key = frameKey;
		// Each edit runs this too, but only another base moves the camera.
		if (!made || key === shownKey) return;
		untrack(() => {
			if (shownKey) lastViews.set(shownKey, made.base.view);
			const last = lastViews.get(key);
			if (last) made.base.view = last;
			else made.base.frameBase(picture.grid);
		});
		shownKey = key;
	});
	$effect(() => stage?.base.showAim(aiming.picture));
	$effect(() => stage?.mark(holding.handles, color));
	$effect(() => stage?.showRibbon(holding.ribbon, color));
	$effect(() => {
		// The handle under the mouse can be gone after a change.
		void holding.handles;
		hovered = null;
	});
</script>

<div class={['view', `view--${isLooking ? 'look' : hand.tool}`]} bind:clientWidth={width} bind:clientHeight={height} onpointermove={(event) => (mouse = { x: event.offsetX, y: event.offsetY })} role="presentation">
	<canvas class="view__canvas" bind:this={canvas} aria-label="3D view of the base. The plan works with the keyboard."></canvas>
	{#if hasProblem}<p class="view__problem">This browser cannot show 3D. The plan still works.</p>{/if}
	{#if label}<p class={['view__label', !hands.isDrawing && (hovered?.kind === 'plus' || (hovered?.kind === 'face' && hovered.isAdding)) && 'view__label--add']} style:left="{mouse.x}px" style:top="{mouse.y}px">{label}</p>{/if}
</div>

<style>
	.view {
		position: absolute;
		inset: 0;
		background: var(--sky);
		overflow: hidden;
	}

	.view__canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		touch-action: none;
		cursor: crosshair;
	}

	.view--select .view__canvas {
		cursor: default;
	}

	.view--look .view__canvas {
		cursor: grab;
	}

	.view--look .view__canvas:active {
		cursor: grabbing;
	}

	.view__canvas:global(.is-on-handle) {
		cursor: pointer;
	}

	.view__problem {
		position: absolute;
		inset: auto 1rem 50%;
		text-align: center;
	}

	.view__label {
		position: absolute;
		z-index: 1;
		padding: 0.2rem 0.5rem;
		border-radius: 3px;
		background: var(--ink);
		color: var(--panel);
		font: 600 1.05rem/1.2 var(--head);
		white-space: nowrap;
		transform: translate(18px, 16px);
		pointer-events: none;
	}

	.view__label--add {
		background: var(--hi);
		color: var(--hi-ink);
	}
</style>
