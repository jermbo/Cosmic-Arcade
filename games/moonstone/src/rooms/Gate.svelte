<!-- Floor 1: a wall of blocks, a stone doorway, and a sun carved behind it. Cold stone and blue moonlight. -->
<script lang="ts">
	import { PHASE_COUNT } from '../core/rooms.ts';
	import type { Point } from '../ui/shapes.ts';
	import { closedPath, moonPhasePath, pointsAround } from '../ui/shapes.ts';

	/** `showsMoons`: the moons over the door. In a game they are at the top of the screen instead. */
	let { light, showsMoons }: { light: number; showsMoons: boolean } = $props();

	const MIDDLE: Point = [500, 510];
	const OUTER = 490;
	const INNER = 392;
	/** Half the gap between two stones of the arch, in degrees. */
	const GAP = 0.35;
	const ARCH_STONES = PHASE_COUNT * 2 - 1;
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
		return { path: closedPath([...outside, ...inside]), x, y, phase: index % 2 ? 0 : (index / 2 + 1) / PHASE_COUNT, shade: index % 2 };
	});
	const jambs = Array.from({ length: 12 }, (_, index) => ({ y: MIDDLE[1] + 4 + index * BLOCK_HEIGHT, shade: index % 2 }));

	/** Lines from one ring to another, like sun rays. */
	const rays = (count: number, near: number, far: number) => {
		const ends = pointsAround(count, far, MIDDLE);
		return pointsAround(count, near, MIDDLE)
			.map(([x, y], index) => `M ${x} ${y} L ${ends[index][0]} ${ends[index][1]}`)
			.join(' ');
	};
</script>

{#snippet carving()}
	<circle cx={MIDDLE[0]} cy={MIDDLE[1]} r="215" />
	<circle cx={MIDDLE[0]} cy={MIDDLE[1]} r="240" />
	<path d={rays(48, 258, 285)} />
	<path d={rays(16, 300, 365)} />
	<path d="M 200 1880 H 800 M 240 1930 H 760 M 280 1980 H 720" />
{/snippet}

<div class="temple-wall"></div>
<!-- Moonlight in the joints of the wall. -->
<div class="temple-wall awake" style:opacity={light ** 1.5}></div>
<svg class="temple-door" viewBox="0 0 1000 2200" preserveAspectRatio="xMidYMin slice">
	{#each jambs as { y, shade } (y)}
		<rect class="temple-block" class:dim={shade} x={MIDDLE[0] - OUTER} {y} width={OUTER - INNER} height={BLOCK_HEIGHT - 5} />
		<rect class="temple-block" class:dim={!shade} x={MIDDLE[0] + INNER} {y} width={OUTER - INNER} height={BLOCK_HEIGHT - 5} />
	{/each}
	<radialGradient id="sign-glow">
		<stop offset="0.2" stop-color="var(--sign-glow)" stop-opacity="0.75" />
		<stop offset="1" stop-color="var(--sign-glow)" stop-opacity="0" />
	</radialGradient>
	{#each arch as { path, x, y, phase, shade } (path)}
		<path class="temple-block" class:dim={shade} d={path} />
		{#if showsMoons && phase > 0}
			<g transform="translate({x} {y})">
				<circle r="74" fill="url(#sign-glow)" />
				<circle class="temple-sign-ring" r={SIGN_RADIUS + 3} />
				<path class="temple-sign" d={moonPhasePath(phase, SIGN_RADIUS)} />
			</g>
		{/if}
	{/each}
	<g class="carving">{@render carving()}</g>
	<g class="carving awake" style:opacity={light ** 1.3}>{@render carving()}</g>
</svg>
<div class="temple-shade"></div>
