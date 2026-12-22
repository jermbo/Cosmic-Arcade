<!-- Five lights of a room, one for each phase of the moon. Draw the lamp itself with `children`; this adds the glow. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Point } from '../ui/shapes.ts';

	let { places, phase, size, children }: { places: Point[]; phase: number; size: number; children: Snippet<[number]> } = $props();
	const id = $props.id();
</script>

<radialGradient id="{id}-glow">
	<stop offset="0" stop-color="var(--lamp)" stop-opacity="0.8" />
	<stop offset="0.4" stop-color="var(--lamp)" stop-opacity="0.25" />
	<stop offset="1" stop-color="var(--lamp)" stop-opacity="0" />
</radialGradient>
{#each places as [x, y], index (index)}
	<g class="lamp" class:lit={index <= phase} transform="translate({x} {y})">
		<circle class="lamp-glow" r={size} fill="url(#{id}-glow)" />
		{@render children(index)}
	</g>
{/each}
