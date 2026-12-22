<!-- The Moon temple behind the game: a wall of blocks, a stone doorway with the phases of the moon, and moonlight.
     It wakes as the moon fills. When nothing happens, nothing here moves. -->
<script lang="ts">
	import { signsLit, SIGN_COUNT, temple } from '../feel/temple.svelte.ts';
	import { closedPath, moonPhasePath, pointsAround } from './shapes.ts';

	let { calm }: { calm: boolean } = $props();

	const MIDDLE: [number, number] = [500, 510];
	const OUTER = 490;
	const INNER = 392;
	/** Half the gap between two stones of the arch, in degrees. */
	const GAP = 0.35;
	const STONE_ANGLE = 180 / SIGN_COUNT;
	const SIGN_RADIUS = 21;
	const BLOCK_HEIGHT = 170;

	/** New moon on the left, full at the top, new again on the right. */
	const arch = Array.from({ length: SIGN_COUNT }, (_, index) => {
		const from = 180 + index * STONE_ANGLE + GAP;
		const sweep = STONE_ANGLE - GAP * 2;
		const outside = pointsAround(6, OUTER, MIDDLE, from, sweep);
		const inside = pointsAround(6, INNER, MIDDLE, from, sweep).reverse();
		const [[x, y]] = pointsAround(1, (OUTER + INNER) / 2, MIDDLE, from + sweep / 2);
		const half = (SIGN_COUNT - 1) / 2;
		return { path: closedPath([...outside, ...inside]), x, y, phase: 1 - Math.abs(index - half) / half, waning: index > half, shade: index % 2 };
	});
	const RAY_COUNT = 14;
	/** Beams from the middle of the door, for a full moon. */
	const rays = Array.from({ length: RAY_COUNT }, (_, index) => closedPath([MIDDLE, ...pointsAround(2, 1500, MIDDLE, (index * 360) / RAY_COUNT, 9)]));

	const lit = $derived(signsLit(temple.light));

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
		{#each arch as { path, x, y, phase, waning, shade }, index (path)}
			<path class="temple-block" class:dim={shade} d={path} />
			<g class="temple-moon" class:lit={index < lit} transform="translate({x} {y})">
				<circle class="temple-sign-glow" r="74" fill="url(#sign-glow)" />
				<circle class="temple-sign-ring" r={SIGN_RADIUS} />
				{#if phase > 0}<path class="temple-sign" d={moonPhasePath(phase, SIGN_RADIUS)} transform={waning ? 'scale(-1 1)' : ''} />{/if}
			</g>
		{/each}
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
