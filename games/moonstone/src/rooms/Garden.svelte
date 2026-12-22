<!-- Floor 3: outside at night. A ruin the forest took back, with lilies, vines and fireflies under the stars. -->
<script lang="ts">
	import { blade, curve, dice, ground } from './drawing.ts';
	import Lamps from './Lamps.svelte';
	import Layer from './Layer.svelte';
	import type { Point } from '../ui/shapes.ts';

	let { light, phase }: { light: number; phase: number } = $props();

	const random = dice(41);
	const stars = Array.from({ length: 60 }, () => ({ x: random() * 1000, y: random() * 620, size: 1.2 + random() * 2.4 }));

	/** A branch that hangs in from a corner, with its leaves. */
	function branch(points: Point[], seed: number) {
		const roll = dice(seed);
		const leaves: string[] = [];
		points.slice(1).forEach(([x, y], index) => {
			const [fromX, fromY] = points[index];
			for (let step = 0; step < 9; step++) {
				const part = step / 9;
				const size = 26 + roll() * 26;
				const angle = roll() * Math.PI * 2;
				const [tipX, tipY] = [Math.cos(angle) * size, Math.sin(angle) * size];
				leaves.push(`M ${(fromX + (x - fromX) * part).toFixed(0)} ${(fromY + (y - fromY) * part).toFixed(0)} q ${(tipX / 2 - tipY * 0.4).toFixed(0)} ${(tipY / 2 + tipX * 0.4).toFixed(0)} ${tipX.toFixed(0)} ${tipY.toFixed(0)} q ${(-tipX / 2 + tipY * 0.4).toFixed(0)} ${(-tipY / 2 - tipX * 0.4).toFixed(0)} ${(-tipX).toFixed(0)} ${(-tipY).toFixed(0)}`);
			}
		});
		return { wood: curve(points), leaves: leaves.join(' ') };
	}
	const back = [branch([[-20, 150], [150, 190], [330, 120], [430, 160]], 8), branch([[1020, 120], [860, 180], [700, 130], [600, 175]], 15)];
	const front = [branch([[-20, 20], [130, 60], [280, 20], [420, 50]], 23), branch([[1020, 10], [880, 70], [720, 25], [570, 45]], 31), branch([[-20, 260], [50, 330], [36, 470]], 4), branch([[1020, 240], [955, 330], [968, 500]], 6)];

	const vines = [70, 118, 205, 800, 872, 940].map((x, index) => {
		const length = 230 + ((index * 97) % 190);
		return { path: curve([[x, 30], [x + 16, length * 0.4], [x - 12, length * 0.75], [x + 6, length]]), end: [x + 6, length] as Point };
	});
	const grass = Array.from({ length: 70 }, () => blade(random() * 1000, 1000, 60 + random() * 110, (random() - 0.5) * 70, 4 + random() * 5));
	const fireflies = Array.from({ length: 22 }, () => ({ x: random() * 1000, y: 150 + random() * 780, size: 3 + random() * 4 }));
	const lilies: Point[] = [[82, 868], [285, 898], [505, 912], [722, 895], [915, 862]];
</script>

<Layer at="top">
	{#each stars as { x, y, size } (x)}<circle cx={x} cy={y} r={size} fill="var(--star-ink)" />{/each}
</Layer>
<Layer at="bottom">
	<path d={ground(430, 70, 7)} fill="var(--far)" />
	<!-- What is left of a wall with arches. -->
	<path fill="var(--mid)" d="M 20 1000 V 560 L 52 545 L 66 520 L 118 528 L 150 505 L 212 530 V 556 H 330 V 1000 H 292 V 720 C 292 610 122 610 122 720 V 1000 Z M 690 1000 V 610 L 742 590 L 768 604 L 850 560 L 886 575 L 930 540 L 985 552 V 1000 H 916 V 740 C 916 640 758 640 758 740 V 1000 Z" />
	<path d={ground(210, 40, 19)} fill="var(--mid)" />
</Layer>
<Layer at="top">
	{#each back as { wood, leaves } (wood)}
		<path d={wood} fill="none" stroke="var(--far)" stroke-width="12" />
		<path d={leaves} fill="var(--far)" />
	{/each}
	{#each vines as { path, end } (path)}
		<path d={path} fill="none" stroke="var(--plant)" stroke-width="5" stroke-linecap="round" />
		<path d="M {end[0]} {end[1] - 6} q 17 12 0 34 q -17 -22 0 -34" fill="var(--bloom)" />
	{/each}
	{#each front as { wood, leaves } (wood)}
		<path d={wood} fill="none" stroke="var(--near)" stroke-width="16" stroke-linecap="round" />
		<path d={leaves} fill="var(--plant)" />
	{/each}
</Layer>
<div class="awake-part" style:opacity={0.15 + light * 0.85}>
	<Layer at="all">
		{#each fireflies as { x, y, size } (x)}
			<ellipse cx={x} cy={y} rx={size * 3} ry={size * 1.6} fill="var(--lamp)" opacity="0.2" />
			<ellipse cx={x} cy={y} rx={size} ry={size * 0.55} fill="var(--lamp)" />
		{/each}
	</Layer>
</div>
<Layer at="bottom">
	{#each grass as leaf (leaf)}<path d={leaf} fill="var(--plant)" />{/each}
	<path d={ground(34, 10, 2)} fill="var(--near)" />
	<Lamps places={lilies} {phase} size={140}>
		{#snippet children()}
			<path d="M 0 0 Q 8 70 -4 140" fill="none" stroke="var(--plant)" stroke-width="8" />
			<path class="lamp-body" d="M 0 14 C -46 4 -52 -26 -50 -44 C -30 -40 -22 -28 -18 -20 C -20 -44 -8 -60 0 -68 C 8 -60 20 -44 18 -20 C 22 -28 30 -40 50 -44 C 52 -26 46 4 0 14 Z" />
			<path class="lamp-lines" d="M 0 8 V -44 M -8 6 Q -28 -8 -36 -28 M 8 6 Q 28 -8 36 -28" />
		{/snippet}
	</Lamps>
</Layer>
