<!-- One past stop on the map: the road bright, the other lines faint, on the ground of its scene. -->
<script lang="ts">
	import type { Leg } from '../app/save.ts';

	let { leg, inY, h, ground }: { leg: Leg; inY: number; h: number; ground: string } = $props();

	const s = $derived(h / leg.size);
	const pt = (c: number) => `${(c % leg.size) * s + s / 2} ${Math.floor(c / leg.size) * s + s / 2}`;
	const last = $derived(leg.road[leg.road.length - 1]);
	const road = $derived(`M 0 ${inY * h} L ${leg.road.map(pt).join(' L ')} L ${leg.size * s} ${Math.floor(last / leg.size) * s + s / 2}`);
</script>

<svg class="map-leg" viewBox={`0 0 ${leg.size * s} ${h}`} width={leg.size * s} height={h} aria-hidden="true">
	<rect width={leg.size * s} height={h} class="map-ground" style={`fill: ${ground}`} />
	{#each leg.others as line, i (i)}
		<path d={`M ${line.map(pt).join(' L ')}`} class="map-other" style={`stroke: var(--c${i + 1})`} />
	{/each}
	<path d={road} class="map-road" />
</svg>
