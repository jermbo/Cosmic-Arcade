<script lang="ts">
	import { birthdaysIn, festivalsIn } from '../../core/data.ts';
	import { DAYS_IN_SEASON } from '../../core/seasons.ts';
	import type { Festival } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import Avatar from '../parts/Avatar.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';

	/** The whole season at a glance. A face opens the villager, and a flag goes to its festival. */
	let { onfestival }: { onfestival: (festival: Festival) => void } = $props();

	// Every season starts on a Monday.
	const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
	const DAYS = Array.from({ length: DAYS_IN_SEASON }, (_, at) => at + 1);

	const season = $derived(store.season);
	const birthdays = $derived(birthdaysIn(season));
	const festivals = $derived(festivalsIn(season));
	const festivalOn = (day: number) => festivals.find((festival) => day >= festival.from && day <= festival.to);
	const bornOn = (day: number) => birthdays.find((birthday) => birthday.day === day)?.villager;
</script>

<section class="panel month" style:--tone="var(--{season})" aria-label="{season} by day">
	<div class="month__week" aria-hidden="true">{#each WEEKDAYS as weekday (weekday)}<span>{weekday}</span>{/each}</div>
	<div class="month__days">
		{#each DAYS as day (day)}
			{const festival = $derived(festivalOn(day))}
			{const villager = $derived(bornOn(day))}
			{#snippet flag()}{#if festival}<PixelIcon name="flag" size={20} /><span class="visually-hidden">{festival.name}</span>{/if}{/snippet}
			{#if villager}
				<a class="month__day month__day--full" href={link('villager', villager.id)}>
					<span class="month__number">{day}</span>
					{@render flag()}
					<span data-part="picture"><Avatar {villager} size="1.6rem" /></span><span class="visually-hidden">{villager.name}'s birthday</span>
				</a>
			{:else if festival}
				<button class="month__day month__day--full" type="button" onclick={() => onfestival(festival)}>
					<span class="month__number">{day}</span>
					{@render flag()}
				</button>
			{:else}
				<span class="month__day"><span class="month__number">{day}</span></span>
			{/if}
		{/each}
	</div>
</section>

<style>
	.month {
		padding: 0.5rem;
	}

	.month__week,
	.month__days {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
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

	.month__day {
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

	.month__day--full {
		background: color-mix(in srgb, var(--tone) 45%, var(--panel));
		box-shadow: inset 0 0 0 2px var(--stroke);
	}

	.month__number {
		position: absolute;
		top: 0.2rem;
		inset-inline-start: 0.3rem;
		font-size: 0.75rem;
		font-weight: 700;
		line-height: 1;
	}
</style>
