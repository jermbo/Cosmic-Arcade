<!-- Floor 4: no walls at all. A polished floor that floats in space, under a great brass machine of planets. -->
<script lang="ts">
	import { dice } from './drawing.ts';
	import Lamps from './Lamps.svelte';
	import Layer from './Layer.svelte';
	import type { Point } from '../ui/shapes.ts';
	import { pointsAround, starPath } from '../ui/shapes.ts';

	let { light, phase }: { light: number; phase: number } = $props();

	const random = dice(1234);
	const stars = Array.from({ length: 150 }, () => ({ x: random() * 1000, y: random() * 1000, size: 0.8 + random() ** 4 * 3.6 }));
	const bright: Point[] = [[120, 250], [890, 330], [70, 560], [935, 640], [300, 90]];

	const HUB: Point = [500, 400];
	const TILT = -14;
	const RINGS = [150, 235, 325, 420, 520];
	const FLATNESS = 0.42;
	/** Where on its ring each planet is, in degrees. */
	const ANGLES = [205, 335, 195, 318, 212];
	const planets = RINGS.map((radius, index): Point => {
		const [[x, y]] = pointsAround(1, radius, [0, 0], ANGLES[index]);
		const tilt = (TILT * Math.PI) / 180;
		const flat = y * FLATNESS;
		return [HUB[0] + x * Math.cos(tilt) - flat * Math.sin(tilt), HUB[1] + x * Math.sin(tilt) + flat * Math.cos(tilt)];
	});
	const PLANET_SIZES = [15, 20, 26, 22, 30];

	/** The floor in perspective: rows get lower as they come near, and all lines meet at the horizon. */
	const HORIZON = 700;
	const ROWS = 7;
	const COLUMNS = 14;
	const rowAt = (row: number) => HORIZON + 300 * (row / ROWS) ** 1.9;
	const columnAt = (column: number, y: number) => 500 + (column - COLUMNS / 2) * (34 + (y - HORIZON) * 0.62);
	const tiles = Array.from({ length: ROWS * COLUMNS }, (_, index) => ({ row: Math.floor(index / COLUMNS), column: index % COLUMNS }))
		.filter(({ row, column }) => (row + column) % 2)
		.map(({ row, column }) => {
			const [top, bottom] = [rowAt(row), rowAt(row + 1)];
			return `M ${columnAt(column, top)} ${top} L ${columnAt(column + 1, top)} ${top} L ${columnAt(column + 1, bottom)} ${bottom} L ${columnAt(column, bottom)} ${bottom} Z`;
		})
		.join(' ');
	const edge = (y: number) => `${columnAt(0, y)} ${y} L ${columnAt(COLUMNS, y)} ${y}`;
</script>

<div class="nebula"></div>
<div class="nebula awake-part bright" style:opacity={light}></div>
<Layer at="top">
	{#each stars as { x, y, size } (x)}<circle cx={x} cy={y} r={size} fill="var(--star-ink)" />{/each}
</Layer>
<Layer at="bottom">
	{#each stars.slice(0, 80) as { x, y, size } (x)}<circle cx={1000 - x} cy={y} r={size} fill="var(--star-ink)" />{/each}
	<path d="M {edge(HORIZON)} L {columnAt(COLUMNS, 1000)} 1000 L {columnAt(0, 1000)} 1000 Z" fill="var(--near)" />
	<path d={tiles} fill="var(--mid)" />
	<path d="M {edge(HORIZON)}" stroke="var(--brass)" stroke-width="7" />
</Layer>
<Layer at="top">
	{#each bright as [x, y] (x)}<path d={starPath(4, 24, 3, 0.02, [x, y])} fill="var(--star-ink)" />{/each}
	<g fill="none" transform="translate({HUB[0]} {HUB[1]}) rotate({TILT})">
		{#each RINGS as radius (radius)}
			<ellipse rx={radius} ry={radius * FLATNESS} stroke="var(--brass-dark)" stroke-width="11" />
			<ellipse rx={radius} ry={radius * FLATNESS} stroke="var(--brass)" stroke-width="4" />
		{/each}
	</g>
	<path d="M 500 -400 V 400" stroke="var(--brass)" stroke-width="8" />
	<circle cx={HUB[0]} cy={HUB[1]} r="54" fill="var(--brass)" />
	<path d={starPath(12, 88, 56, 0.05, HUB)} fill="var(--brass)" />
	<Lamps places={planets} {phase} size={120}>
		{#snippet children(index)}
			<circle class="lamp-body" r={PLANET_SIZES[index]} />
			{#if index % 2}<ellipse class="lamp-lines" rx={PLANET_SIZES[index] * 1.75} ry={PLANET_SIZES[index] * 0.45} transform="rotate(-18)" />{/if}
		{/snippet}
	</Lamps>
</Layer>
