<script lang="ts">
	import { birthdaysIn, festivals } from '../../core/data.ts';
	import { SEASONS } from '../../core/types.ts';
	import type { Festival, Season, Villager } from '../../core/types.ts';
	import { move } from '../../motion/transitions.ts';
	import { store } from '../../state/save.svelte.ts';
	import Avatar from '../parts/Avatar.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import RowList from '../parts/RowList.svelte';
	import VillagerRow from '../parts/VillagerRow.svelte';

	type Entry = { day: number; villager?: Villager; festival?: Festival };

	// Every season starts on a Monday.
	const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
	const DAYS = Array.from({ length: 28 }, (_, at) => at + 1);

	const season = $derived(store.season);
	const birthdays = $derived(birthdaysIn(season));
	const seasonFestivals = $derived(festivals.filter((festival) => festival.season === season));
	const entries = $derived<Entry[]>(
		[...seasonFestivals.map((festival) => ({ day: festival.from, festival })), ...birthdays].sort((a, b) => a.day - b.day),
	);

	const festivalOn = (day: number) => seasonFestivals.find((festival) => day >= festival.from && day <= festival.to);
	const bornOn = (day: number) => birthdays.filter((birthday) => birthday.day === day).map(({ villager }) => villager);
	/** The first entry of the list that covers a day, to jump to. */
	const targetOf = (day: number) => (bornOn(day).length > 0 ? day : festivalOn(day)?.from);

	const SEASON_SOUNDS = ['first', 'second', 'third', 'fourth'];

	/** The seasons lie next to each other, so a later one comes in from the right. */
	function pick(next: Season) {
		if (next === season) return;
		move(SEASONS.indexOf(next) < SEASONS.indexOf(season) ? 'sheet-left' : 'sheet-right', () => store.setSeason(next));
	}

	function jumpTo(day: number) {
		document.getElementById(`day-${targetOf(day)}`)?.scrollIntoView({ block: 'center' });
	}
</script>

<div class="stack">
	<h1 class="visually-hidden">Calendar</h1>
	<div class="calendar__seasons" role="radiogroup" aria-label="Season">
		{#each SEASONS as option, at (option)}
			<button class="calendar__season" type="button" role="radio" aria-checked={season === option} data-sound={SEASON_SOUNDS[at]} onclick={() => pick(option)}>
				<PixelIcon name={option} size={28} />{option}
			</button>
		{/each}
	</div>

	<div class="calendar__columns">
		<section class="panel calendar__month" style:--tone="var(--{season})" aria-label="{season} by day">
			<div class="calendar__week" aria-hidden="true">{#each WEEKDAYS as weekday (weekday)}<span>{weekday}</span>{/each}</div>
			<div class="calendar__days">
				{#each DAYS as day (day)}
					{@const festival = festivalOn(day)}
					{@const born = bornOn(day)}
					{#if festival || born.length > 0}
						<button class="calendar__day calendar__day--full" class:calendar__day--festival={festival} type="button" onclick={() => jumpTo(day)}>
							<span class="calendar__number">{day}</span>
							{#if festival}<PixelIcon name="flag" size={20} /><span class="visually-hidden">{festival.name}</span>{/if}
							{#each born as villager (villager.id)}<Avatar {villager} size="1.6rem" /><span class="visually-hidden">{villager.name}'s birthday</span>{/each}
						</button>
					{:else}
						<span class="calendar__day"><span class="calendar__number">{day}</span></span>
					{/if}
				{/each}
			</div>
		</section>

		<RowList {entries} key={({ day, villager, festival }) => `${day} ${villager?.id ?? festival?.id}`}>
			{#snippet row({ day, villager, festival })}
				<div id="day-{day}">
					{#if villager}
						<VillagerRow {villager} {day} />
					{:else if festival}
						<div class="festival">
							<span class="festival__day">{festival.from}</span>
							<PixelIcon name="flag" size={36} />
							<div>
								<strong>{festival.name}</strong>
								{#if festival.to > festival.from}<span class="tag">Until day {festival.to}</span>{/if}
								<p class="soft small">{[festival.place, festival.time].filter((part) => part).join(', ')}</p>
							</div>
						</div>
					{/if}
				</div>
			{/snippet}
		</RowList>
	</div>
</div>

<style>
	.calendar__seasons {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.6rem;
		padding: var(--pixel);
	}

	.calendar__season {
		display: grid;
		justify-items: center;
		gap: 0.2rem;
		min-height: 3.75rem;
		padding: 0.4rem 0;
		border: 0;
		background: var(--panel);
		font-weight: 600;
		text-transform: capitalize;
		box-shadow:
			0 calc(-1 * var(--pixel)) var(--stroke),
			0 var(--pixel) var(--stroke),
			calc(-1 * var(--pixel)) 0 var(--stroke),
			var(--pixel) 0 var(--stroke);
	}

	.calendar__season[aria-checked='true'] {
		background: var(--gold);
		color: var(--gold-ink);
	}

	.calendar__columns {
		display: grid;
		gap: var(--gap);
		align-items: start;
	}

	@container page (width > 44rem) {
		.calendar__columns {
			grid-template-columns: minmax(18rem, 5fr) 6fr;
		}

		.calendar__month {
			position: sticky;
			top: var(--pixel);
		}
	}

	.calendar__month {
		padding: 0.5rem;
	}

	.calendar__week,
	.calendar__days {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 3px;
	}

	/* On the smallest phones, each day still gets the width of a finger. */
	@container page (width < 23.5rem) {
		.calendar__month {
			padding: 0.25rem;
		}

		.calendar__week,
		.calendar__days {
			gap: 2px;
		}
	}

	.calendar__week {
		padding-bottom: 0.25rem;
		color: var(--ink-soft);
		font-size: 0.75rem;
		font-weight: 600;
		text-align: center;
	}

	.calendar__day {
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
	}

	.calendar__day--full {
		background: color-mix(in srgb, var(--tone) 45%, var(--panel));
		box-shadow: inset 0 0 0 2px var(--stroke);
	}

	.calendar__number {
		position: absolute;
		top: 0.2rem;
		inset-inline-start: 0.3rem;
		font-size: 0.75rem;
		font-weight: 700;
		line-height: 1;
	}

	.festival {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.5rem;
		padding: 0.55rem 0.75rem;
	}

	.festival__day {
		flex: none;
		width: 1.75rem;
		font: 700 1.25rem/1 var(--font-body);
		text-align: center;
	}
</style>
