<!-- One moon for each room of the level. Rooms you left are lit, and the room you are in has a ring. -->
<script lang="ts">
	import { ROOMS_PER_LEVEL } from '../core/rooms.ts';
	import { moonPhasePath } from './shapes.ts';

	let { room, level, note }: { room: number; level: number; note: string } = $props();
	const GAP = 44;
	const RADIUS = 11;
	/** From a thin moon in the first room to a full one in the last. */
	const moons = Array.from({ length: ROOMS_PER_LEVEL }, (_, index) => ({ x: 22 + index * GAP, path: moonPhasePath((index + 1) / ROOMS_PER_LEVEL, RADIUS) }));
</script>

<div class="phases">
	<svg viewBox="0 0 {ROOMS_PER_LEVEL * GAP} 34" role="img" aria-label="Level {level}, room {room + 1} of {ROOMS_PER_LEVEL}">
		{#each moons as { x, path }, index (x)}
			<g class="phase" class:done={index < room} class:here={index === room} transform="translate({x} 17)">
				<circle class="phase-ring" r={RADIUS + 1} />
				<path class="phase-moon" d={path} />
				{#if index === room}<circle class="phase-here" r={RADIUS + 5} />{/if}
			</g>
		{/each}
	</svg>
	<p>{note}</p>
</div>
