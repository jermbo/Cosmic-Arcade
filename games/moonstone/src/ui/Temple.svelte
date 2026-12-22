<!-- The Moon temple behind the game: a wall of blocks, a stone doorway with the phases of the moon, and moonlight.
     It wakes as the moon fills. When nothing happens, nothing here moves. -->
<script lang="ts">
	import { ROOMS_PER_LEVEL } from '../core/rooms.ts';
	import { ROOMS } from '../feel/rooms.ts';
	import { temple } from '../feel/temple.svelte.ts';
	import RoomCarving from './RoomCarving.svelte';
	import { closedPath, moonPhasePath, pointsAround } from './shapes.ts';

	/** `showsRooms`: the moons over the door, one for each room. In a game they are at the top of the screen instead. */
	let { calm, showsRooms }: { calm: boolean; showsRooms: boolean } = $props();

	const MIDDLE: [number, number] = [500, 510];
	const OUTER = 490;
	const INNER = 392;
	/** Half the gap between two stones of the arch, in degrees. */
	const GAP = 0.35;
	const ARCH_STONES = ROOMS_PER_LEVEL * 2 - 1;
	const STONE_ANGLE = 180 / ARCH_STONES;
	const SIGN_RADIUS = 27;
	const BLOCK_HEIGHT = 170;

	/** Every other stone of the arch has a moon: thin on the left, full on the right. */
	const arch = Array.from({ length: ARCH_STONES }, (_, index) => {
		const from = 180 + index * STONE_ANGLE + GAP;
		const sweep = STONE_ANGLE - GAP * 2;
		const outside = pointsAround(6, OUTER, MIDDLE, from, sweep);
		const inside = pointsAround(6, INNER, MIDDLE, from, sweep).reverse();
		const [[x, y]] = pointsAround(1, (OUTER + INNER) / 2, MIDDLE, from + sweep / 2);
		return { path: closedPath([...outside, ...inside]), x, y, phase: index % 2 ? 0 : (index / 2 + 1) / ROOMS_PER_LEVEL, shade: index % 2 };
	});
	const RAY_COUNT = 14;
	/** Beams from the middle of the door, for a full moon. */
	const rays = Array.from({ length: RAY_COUNT }, (_, index) => closedPath([MIDDLE, ...pointsAround(2, 1500, MIDDLE, (index * 360) / RAY_COUNT, 9)]));

	const GRAINS = 26;
	/** New grains for each tremor. They fall from the arch and the top of the wall. */
	const grains = $derived(
		temple.tremors
			? Array.from({ length: GRAINS }, (_, index) => ({ id: `${temple.tremors}-${index}`, x: Math.random() * 100, size: 2 + Math.random() * 4, wait: Math.random() * 500, time: 1300 + Math.random() * 1200, drift: (Math.random() - 0.5) * 50 }))
			: [],
	);

	const jambs = Array.from({ length: 12 }, (_, index) => ({ y: MIDDLE[1] + 4 + index * BLOCK_HEIGHT, shade: index % 2 }));
</script>

<div class="temple" aria-hidden="true">
	<div class="temple-wall"></div>
	<!-- Moonlight in the joints of the wall. -->
	<div class="temple-wall awake" style:opacity={temple.light ** 1.5}></div>
	<svg class="temple-door" viewBox="0 0 1000 2200" preserveAspectRatio="xMidYMin slice">
		{#each jambs as { y, shade } (y)}
			<rect class="temple-block" class:dim={shade} x={MIDDLE[0] - OUTER} {y} width={OUTER - INNER} height={BLOCK_HEIGHT - 5} />
			<rect class="temple-block" class:dim={!shade} x={MIDDLE[0] + INNER} {y} width={OUTER - INNER} height={BLOCK_HEIGHT - 5} />
		{/each}
		<defs>
			<radialGradient id="sign-glow">
				<stop offset="0.2" stop-color="var(--sign-glow)" stop-opacity="0.75" />
				<stop offset="1" stop-color="var(--sign-glow)" stop-opacity="0" />
			</radialGradient>
		</defs>
		{#each arch as { path, x, y, phase, shade } (path)}
			<path class="temple-block" class:dim={shade} d={path} />
			{#if showsRooms && phase > 0}
				<g class="temple-moon lit" transform="translate({x} {y})">
					<circle class="temple-sign-glow" r="74" fill="url(#sign-glow)" />
					<circle class="temple-sign-ring" r={SIGN_RADIUS + 3} />
					<path class="temple-sign" d={moonPhasePath(phase, SIGN_RADIUS)} />
				</g>
			{/if}
		{/each}
		{#key temple.room}
			<g class="room-carving"><RoomCarving id={ROOMS[temple.room].id} /></g>
			<g class="room-carving awake" style:opacity={temple.light ** 1.3}><RoomCarving id={ROOMS[temple.room].id} /></g>
		{/key}
	</svg>
	<div class="temple-shade"></div>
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
