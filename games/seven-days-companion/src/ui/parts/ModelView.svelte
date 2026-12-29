<script module lang="ts">
	/** The last camera of each base, so the angle stays when the view comes back. */
	const lastViews = new Map<string, View>();
</script>

<script lang="ts">
	// The 3D view of the base.
	import { untrack } from 'svelte';
	import type { Snippet } from 'svelte';
	import { BaseScene } from '../../scene/base-scene.ts';
	import type { Ray } from '../../engine/aim.ts';
	import type { ModelPicture, View } from '../../scene/base-scene.ts';
	import Icon from './Icon.svelte';

	interface Props {
		picture: ModelPicture;
		/** The id of the base. Another base gets its own camera. */
		frameKey: string;
		tap?: (ray: Ray) => void;
		/** Looks from one cell to another, with the eyes of the player. */
		eyes?: { from: number; to: number } | null;
		/** Where the zombie is on its walk. */
		walkAt?: number | null;
		children?: Snippet;
	}
	const { picture, frameKey, tap, eyes = null, walkAt = null, children }: Props = $props();

	let canvas = $state<HTMLCanvasElement | null>(null);
	let width = $state(0);
	let height = $state(0);
	let scene = $state.raw<BaseScene | null>(null);
	let hasProblem = $state(false);
	let shownKey = '';

	$effect(() => {
		if (!canvas) return;
		try {
			const made = new BaseScene(canvas, (ray) => tap?.(ray));
			scene = made;
			return () => {
				if (shownKey) lastViews.set(shownKey, made.view);
				made.stop();
				scene = null;
				shownKey = '';
			};
		} catch {
			hasProblem = true;
		}
	});
	$effect(() => scene?.setSize(width, height));
	$effect(() => scene?.show(picture));
	$effect(() => {
		const made = scene;
		const key = frameKey;
		// Each edit runs this too, but only another base moves the camera.
		if (!made || key === shownKey) return;
		untrack(() => {
			if (shownKey) lastViews.set(shownKey, made.view);
			const last = lastViews.get(key);
			if (last) made.view = last;
			else made.frameBase(picture.grid);
		});
		shownKey = key;
	});
	$effect(() => scene?.lookFrom(eyes));
	$effect(() => {
		void picture;
		scene?.walkTo(walkAt ?? 0);
	});
</script>

<div class="model" bind:clientWidth={width} bind:clientHeight={height}>
	<canvas class="model__canvas" bind:this={canvas} aria-label="3D view of the base. Drag to turn it."></canvas>
	{#if hasProblem}
		<p class="model__problem">This browser cannot show 3D. The plan still works.</p>
	{/if}
	{#if !eyes}
		<div class="model__zoom">
			<button class="btn btn--icon" onclick={() => scene?.frameBase(picture.grid)} aria-label="Show the whole base"><Icon name="fit" /></button>
		</div>
	{/if}
	{@render children?.()}
</div>

<style>
	.model {
		position: relative;
		height: 100%;
		background: var(--sky);
		overflow: hidden;
	}

	.model__canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		touch-action: none;
		cursor: grab;
	}

	.model__problem {
		position: absolute;
		inset: auto 1rem 50%;
		text-align: center;
	}

	.model__zoom {
		position: absolute;
		left: 0.5rem;
		bottom: 0.6rem;
	}
</style>
