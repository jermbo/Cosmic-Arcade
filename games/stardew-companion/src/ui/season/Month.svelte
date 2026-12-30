<script lang="ts">
	import type { Snippet } from 'svelte';
	import { DAYS_IN_SEASON } from '../../core/seasons.ts';
	import type { Season } from '../../core/types.ts';

	/** A season as a calendar. `cell` draws one day, in an element with the class "month__day". */
	let { season, label, cell }: { season: Season; label: string; cell: Snippet<[number]> } = $props();

	// Every season starts on a Monday.
	const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
	const DAYS = Array.from({ length: DAYS_IN_SEASON }, (_, at) => at + 1);
</script>

<section class="panel month" style:--tone="var(--{season})" aria-label={label}>
	<div class="month__week" aria-hidden="true">{#each WEEKDAYS as weekday (weekday)}<span>{weekday}</span>{/each}</div>
	<div class="month__days">{#each DAYS as day (day)}{@render cell(day)}{/each}</div>
</section>

<style>
	.month {
		padding: 0.5rem;
	}

	.month__week,
	.month__days {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 3px;
	}

	/* On the smallest phones, each day still gets the width of a finger. */
	@container page (width < 23.5rem) {
		.month {
			padding: 0.25rem;
		}

		.month__week,
		.month__days {
			gap: 2px;
		}
	}

	.month__week {
		padding-bottom: 0.25rem;
		color: var(--ink-soft);
		font-size: 0.75rem;
		font-weight: 600;
		text-align: center;
	}

	/* The days come from the screen that uses this calendar. */
	.month :global(.month__day) {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: center;
		align-content: end;
		gap: 2px;
		min-height: 3.1rem;
		padding: 1.05rem 0 0.2rem;
		border: 0;
		background: var(--panel-high);
		color: inherit;
	}

	.month :global(.month__day--full) {
		background: color-mix(in srgb, var(--tone) 45%, var(--panel));
		box-shadow: inset 0 0 0 2px var(--stroke);
	}

	.month :global(.month__number) {
		position: absolute;
		top: 0.2rem;
		inset-inline-start: 0.3rem;
		font-size: 0.75rem;
		font-weight: 700;
		line-height: 1;
	}
</style>
