<!-- Floor 5: the heart of the temple. A hall of red pillars and gold, with a great sun and hanging lanterns. Warm firelight. -->
<script lang="ts">
	import Lamps from './Lamps.svelte';
	import Layer from './Layer.svelte';
	import type { Point } from '../ui/shapes.ts';
	import { pointsAround, starPath } from '../ui/shapes.ts';

	let { light, phase }: { light: number; phase: number } = $props();

	const SUN: Point = [500, 300];
	/** Pillars from far to near. `x` is from the side of the screen to the middle of the pillar. */
	const PILLARS = [
		{ x: 262, width: 46, paint: 'var(--far)' },
		{ x: 172, width: 74, paint: 'var(--mid)' },
		{ x: 48, width: 118, paint: 'var(--pillar)' },
	];
	const sides = PILLARS.flatMap((pillar) => [{ ...pillar }, { ...pillar, x: 1000 - pillar.x }]);
	const FLUTES = [-0.3, -0.1, 0.1, 0.3];
	const beads = pointsAround(36, 214, SUN);
	const lanterns: Point[] = [[85, 290], [285, 245], [500, 275], [715, 245], [915, 290]];
	const STEPS = [{ y: 830, side: 210 }, { y: 872, side: 130 }, { y: 922, side: 40 }];
</script>

<div class="hall-glow awake-part" style:opacity={0.35 + light * 0.65}></div>
<Layer at="top">
	<!-- The great sun, inlaid with gold. -->
	<g opacity="0.75">
		<path d={starPath(24, 400, 250, 0.03, SUN)} fill="var(--gold-dim)" />
		<path d={starPath(24, 320, 236, 0.03, SUN)} fill="var(--gold-mid)" />
	</g>
	<circle cx={SUN[0]} cy={SUN[1]} r="236" fill="var(--mid)" />
	<circle cx={SUN[0]} cy={SUN[1]} r="236" fill="none" stroke="var(--gold-line)" stroke-width="7" />
	{#each beads as [x, y] (`${x} ${y}`)}<circle cx={x} cy={y} r="6.5" fill="var(--gold-line)" />{/each}
	<circle cx={SUN[0]} cy={SUN[1]} r="192" fill="none" stroke="var(--gold-line)" stroke-width="4" />
</Layer>
<Layer at="all">
	{#each sides as { x, width, paint } (x)}
		<rect x={x - width / 2} y="-10" {width} height="1020" fill={paint} />
		{#each FLUTES as part (part)}<rect x={x + width * part - width * 0.035} y="-10" width={width * 0.07} height="1020" fill="var(--flute)" />{/each}
	{/each}
</Layer>
<Layer at="top">
	<!-- The beam under the roof, with a row of gold triangles. -->
	<rect x="-10" y="-10" width="1020" height="62" fill="var(--near)" />
	<path d={Array.from({ length: 25 }, (_, index) => `M ${index * 40} 8 l 20 32 l 20 -32 Z`).join(' ')} fill="var(--gold-mid)" />
	<rect x="-10" y="50" width="1020" height="7" fill="var(--gold-line)" />
	<Lamps places={lanterns} {phase} size={170}>
		{#snippet children(index)}
			<path d="M 0 -36 V {52 - lanterns[index][1]}" stroke="var(--gold-mid)" stroke-width="4" />
			<path class="lamp-body" d="M -22 -26 H 22 L 32 6 L 16 34 H -16 L -32 6 Z" />
			<path class="lamp-lines" d="M -32 6 H 32 M -9 -26 L -12 34 M 9 -26 L 12 34" />
			<path d="M -26 -26 H 26 L 12 -42 H -12 Z M -16 34 H 16 L 0 50 Z" fill="var(--gold-mid)" />
		{/snippet}
	</Lamps>
</Layer>
<Layer at="bottom">
	{#each STEPS as { y, side } (y)}
		<rect x={side} {y} width={1000 - side * 2} height="200" fill="var(--near)" />
		<rect x={side} {y} width={1000 - side * 2} height="9" fill="var(--gold-mid)" />
	{/each}
</Layer>
