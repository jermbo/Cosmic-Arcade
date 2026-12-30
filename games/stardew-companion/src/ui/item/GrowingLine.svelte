<script lang="ts">
	import { DAYS_IN_SEASON } from '../../core/seasons.ts';

	/** The days from planting to the end of the season as a line, with a block for each harvest. The words above it say the same. */
	let { from, lastDay, harvests }: { from: number; lastDay: number; harvests: number[] } = $props();

	const lastHarvest = $derived(harvests.at(-1));
	const seasonEnds = $derived(Array.from({ length: lastDay / DAYS_IN_SEASON - 1 }, (_, season) => (season + 1) * DAYS_IN_SEASON));
</script>

<svg class="growing" viewBox="0 0 {lastDay} 1" preserveAspectRatio="none" aria-hidden="true">
	{#if lastHarvest}<rect class="growing__plant" x={from - 1} y="0" width={lastHarvest - from + 1} height="1" />{/if}
	{#each harvests as day (day)}<rect class="growing__harvest" x={day - 0.9} y="0" width="0.8" height="1" />{/each}
	{#each seasonEnds as day (day)}<rect class="growing__season" x={day - 0.15} y="0" width="0.3" height="1" />{/each}
</svg>

<style>
	.growing {
		display: block;
		width: 100%;
		height: 0.8rem;
		background: var(--slot);
	}

	.growing__plant {
		fill: color-mix(in srgb, var(--green) 35%, transparent);
	}

	.growing__harvest {
		fill: var(--green);
	}

	.growing__season {
		fill: var(--ink-soft);
	}
</style>
