<!-- The room behind the game. Each floor has its own scene (src/rooms). A new phase of the moon takes you a bit deeper into it.
     When nothing happens, nothing here moves. -->
<script lang="ts">
	import { ROOMS } from '../feel/rooms.ts';
	import { temple } from '../feel/temple.svelte.ts';
	import Garden from '../rooms/Garden.svelte';
	import Gate from '../rooms/Gate.svelte';
	import Shrine from '../rooms/Shrine.svelte';
	import Stars from '../rooms/Stars.svelte';
	import Well from '../rooms/Well.svelte';
	import { closedPath, pointsAround } from './shapes.ts';
	import type { Point } from './shapes.ts';

	/** `showsMoons`: the moons over the door of the first room. */
	let { calm, showsMoons }: { calm: boolean; showsMoons: boolean } = $props();

	const SCENES = { gate: Gate, well: Well, garden: Garden, stars: Stars, shrine: Shrine };
	const id = $derived(ROOMS[temple.room].id);
	const Scene = $derived(SCENES[id]);
	/** How much nearer each phase brings you. */
	const CLOSER = 0.055;

	const DOOR: Point = [500, 510];
	const RAY_COUNT = 14;
	/** Beams from the middle of the door, for a full moon. */
	const rays = Array.from({ length: RAY_COUNT }, (_, index) => closedPath([DOOR, ...pointsAround(2, 1500, DOOR, (index * 360) / RAY_COUNT, 9)]));

	const GRAINS = 26;
	/** New grains for each tremor. They fall from the top of the room. */
	const grains = $derived(
		temple.tremors
			? Array.from({ length: GRAINS }, (_, index) => ({ id: `${temple.tremors}-${index}`, x: Math.random() * 100, size: 2 + Math.random() * 4, wait: Math.random() * 500, time: 1300 + Math.random() * 1200, drift: (Math.random() - 0.5) * 50 }))
			: [],
	);
</script>

<div class="temple" aria-hidden="true">
	{#key id}
		<div class="scene" class:calm style:--closer={1 + temple.phase * CLOSER}>
			<Scene light={temple.light} phase={temple.phase} {showsMoons} />
		</div>
	{/key}
	<div class="temple-light" style:opacity={0.35 + 0.65 * temple.light}></div>
	{#if !calm}
		{#key temple.floods}
			{#if temple.floods}
				<svg class="temple-flood" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMin slice">
					<g>{#each rays as path (path)}<path d={path} />{/each}</g>
				</svg>
			{/if}
		{/key}
		{#key temple.tremors}
			{#if temple.tremors}<div class="temple-flash"></div>{/if}
		{/key}
		{#each grains as grain (grain.id)}
			<i class="temple-grain" style:left="{grain.x}%" style:width="{grain.size}px" style:height="{grain.size}px" style:--drift="{grain.drift}px" style:animation-delay="{grain.wait}ms" style:animation-duration="{grain.time}ms"></i>
		{/each}
	{/if}
</div>
