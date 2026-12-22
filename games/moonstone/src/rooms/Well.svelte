<!-- Floor 2: deep under water, at the bottom of a round well. Far above is its mouth, and light falls in. Soft, wet rock. -->
<script lang="ts">
	import { blade, cliff, dice, ground } from './drawing.ts';
	import Lamps from './Lamps.svelte';
	import Layer from './Layer.svelte';
	import type { Point } from '../ui/shapes.ts';

	let { light, phase }: { light: number; phase: number } = $props();

	const RINGS = [{ size: 330, y: 150 }, { size: 262, y: 118 }, { size: 206, y: 92 }];
	const BEAMS = ['M 380 70 L 455 70 L 330 1000 L 60 1000 Z', 'M 465 70 L 530 70 L 590 1000 L 400 1000 Z', 'M 545 70 L 620 70 L 960 1000 L 720 1000 Z'];

	const random = dice(77);
	const weeds = Array.from({ length: 26 }, () => {
		const x = random() * 1000;
		// Most of them grow at the sides.
		const side = Math.abs(x - 500) / 500;
		return blade(x, 985, 90 + random() * 90 + side * 170, (random() - 0.5) * 110, 7 + random() * 7);
	});
	const bubbles = Array.from({ length: 34 }, () => ({ x: random() * 1000, y: random() * 1000, size: 3 + random() ** 3 * 17 }));
	const shells: Point[] = [[70, 905], [262, 938], [500, 952], [735, 935], [925, 900]];
</script>

<Layer at="all">
	<path d={cliff('left', 150, 44, 5)} fill="var(--far)" />
	<path d={cliff('right', 150, 44, 9)} fill="var(--far)" />
	<path d={cliff('left', 62, 34, 21)} fill="var(--mid)" />
	<path d={cliff('right', 62, 34, 33)} fill="var(--mid)" />
</Layer>
<Layer at="top">
	<!-- The mouth of the well: rings of stone, one over the other. -->
	{#each RINGS as { size, y }, index (size)}
		<ellipse cx="500" cy={y} rx={size} ry={size * 0.36} fill="none" stroke="var(--ring)" stroke-width={52 - index * 8} stroke-dasharray="{86 - index * 16} 6" stroke-opacity={0.5 + index * 0.2} />
	{/each}
	<ellipse cx="500" cy="80" rx="172" ry="60" fill="var(--mouth)" />
	<ellipse cx="500" cy="80" rx="172" ry="60" fill="#fff" opacity={light * 0.55} />
</Layer>
<div class="awake-part" style:opacity={0.3 + light * 0.7}>
	<Layer at="all">
		<linearGradient id="well-beam" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="var(--beam)" stop-opacity="0.75" />
			<stop offset="0.85" stop-color="var(--beam)" stop-opacity="0" />
		</linearGradient>
		{#each BEAMS as beam (beam)}<path d={beam} fill="url(#well-beam)" />{/each}
	</Layer>
</div>
<Layer at="bottom">
	<path d={ground(120, 26, 3)} fill="var(--mid)" />
	<!-- A pillar that fell long ago. -->
	<g fill="var(--ring)" transform="rotate(-9 800 880)">
		<rect x="660" y="850" width="74" height="70" rx="8" />
		<rect x="740" y="850" width="118" height="70" rx="8" />
		<rect x="864" y="850" width="90" height="70" rx="8" />
		<rect x="960" y="838" width="34" height="94" rx="8" />
	</g>
	{#each weeds as weed (weed)}<path d={weed} fill="var(--plant)" />{/each}
	<path d={ground(58, 18, 12)} fill="var(--near)" />
	<Lamps places={shells} {phase} size={130}>
		{#snippet children()}
			<path class="lamp-body" d="M 0 -34 C 26 -34 40 -8 34 12 L 12 22 H -12 L -34 12 C -40 -8 -26 -34 0 -34 Z" />
			<path class="lamp-lines" d="M 0 18 V -26 M -8 18 L -20 -20 M 8 18 L 20 -20" />
		{/snippet}
	</Lamps>
</Layer>
<Layer at="top">
	{#each bubbles as { x, y, size } (x)}<circle class="bubble" cx={x} cy={y} r={size} />{/each}
</Layer>
