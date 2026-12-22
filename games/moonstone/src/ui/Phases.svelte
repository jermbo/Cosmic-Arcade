<!-- The phases of the moon on this floor. The ones you reached are lit, and the next one has a ring. -->
<script lang="ts">
	import { PHASE_COUNT } from '../core/rooms.ts';
	import { moonPhasePath } from './shapes.ts';

	let { phase, note }: { phase: number; note: string } = $props();
	const GAP = 44;
	const RADIUS = 11;
	/** From a thin moon to a full one. */
	const moons = Array.from({ length: PHASE_COUNT }, (_, index) => ({ x: 22 + index * GAP, path: moonPhasePath((index + 1) / PHASE_COUNT, RADIUS) }));
</script>

<div class="phases">
	<svg viewBox="0 0 {PHASE_COUNT * GAP} 34" role="img" aria-label="Moon phase {phase} of {PHASE_COUNT}">
		{#each moons as { x, path }, index (x)}
			<g class="phase" class:done={index < phase} class:here={index === phase} transform="translate({x} 17)">
				<circle class="phase-ring" r={RADIUS + 1} />
				<path class="phase-moon" d={path} />
				{#if index === phase}<circle class="phase-here" r={RADIUS + 5} />{/if}
			</g>
		{/each}
	</svg>
	<p>{note}</p>
</div>
