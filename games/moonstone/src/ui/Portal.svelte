<!-- What goes over everything: the ring of light at a new phase of the moon, and the flight to the next floor. A tap makes it faster. It is not on the page when there is no flight. -->
<script lang="ts">
	import { frameLoop } from '@arcade/app-life';
	import { onMount, untrack } from 'svelte';
	import { audio } from '../app/audio.ts';
	import type { Spot } from '../core/rooms.ts';
	import { ROOMS } from '../feel/rooms.ts';
	import type { Trip } from '../feel/temple.svelte.ts';
	import { flight, steps, temple } from '../feel/temple.svelte.ts';
	import { CALM_FLIGHT, FLIGHT, viewAt } from '../fx/flight.ts';
	import { LightCanvas } from '../fx/light-canvas.ts';
	import { PortalGl } from '../fx/portal-gl.ts';
	import { pullLight } from '../fx/pull.ts';

	let { calm }: { calm: boolean } = $props();

	const FASTER = 3;
	const LONGEST_FRAME = 0.1;
	const NAME_MS = 2400;

	let portal: PortalGl | null = null;
	let host = $state<HTMLElement>();
	let sky = $state<HTMLCanvasElement>();
	let speed = 1;
	/** The name of the new room, shown for a moment. */
	let arrived = $state.raw<Spot | null>(null);

	// Made ahead of time, so the first flight does not start with a hitch.
	onMount(() => {
		const timer = setTimeout(() => (portal ??= PortalGl.make()), 1500);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		const { trip } = flight;
		if (trip && host && sky) return untrack(() => fly(trip, host!, sky!));
	});

	$effect(() => {
		if (!arrived) return;
		const timer = setTimeout(() => (arrived = null), NAME_MS);
		return () => clearTimeout(timer);
	});

	function fly(trip: Trip, overlay: HTMLElement, canvas: HTMLCanvasElement) {
		if (!calm) portal ??= PortalGl.make();
		const tunnel = !calm && portal?.works ? portal : null;
		const plan = tunnel ? FLIGHT : CALM_FLIGHT;
		const old = ROOMS[temple.room];
		const next = ROOMS[trip.to.room];
		const light = tunnel && new LightCanvas(canvas, () => ({ left: 0, top: 0, unitX: 1, unitY: 1 }));
		if (tunnel) {
			tunnel.begin({ fromStone: old.stone, fromLight: old.light, toStone: next.stone, toLight: next.light });
			overlay.prepend(tunnel.canvas);
			pullLight(light!, trip.stones, trip.moon, trip.stoneSize);
			audio.fly(plan.inside);
		}
		speed = 1;
		let time = 0;
		const moments = [
			{ at: plan.inside, run: trip.onInside },
			{ at: plan.arrives, run: () => arrive(trip) },
			{ at: plan.ends, run: trip.onEnd },
		];

		const loop = frameLoop((seconds) => {
			time += Math.min(LONGEST_FRAME, seconds) * speed;
			if (tunnel) tunnel.draw(viewAt(time, trip.moon, innerWidth, innerHeight));
			else overlay.style.opacity = String(Math.min(1, time / plan.inside, Math.max(0, (plan.ends - time) / (plan.ends - plan.arrives))));
			while (moments.length && time >= moments[0].at) moments.shift()!.run();
			return moments.length ? Infinity : 0;
		}, { wakeOnInput: false });
		loop.wake();
		return () => {
			loop.stop();
			light?.destroy();
			tunnel?.canvas.remove();
		};
	}

	function arrive(trip: Trip) {
		arrived = trip.to;
		audio.arrive();
		trip.onArrive();
	}
</script>

{#if flight.trip}
	<div class="portal" class:calm bind:this={host} onpointerdown={() => (speed = FASTER)} role="presentation">
		<canvas bind:this={sky}></canvas>
	</div>
{/if}
{#if steps.last && !calm}
	{#key steps.last.id}<div class="step-ring" style:left="{steps.last.x}px" style:top="{steps.last.y}px"></div>{/key}
{/if}
{#if arrived}
	<div class="room-name" role="status">
		<b>{ROOMS[arrived.room].name}</b>
		<span>Floor {arrived.floor}</span>
	</div>
{/if}
