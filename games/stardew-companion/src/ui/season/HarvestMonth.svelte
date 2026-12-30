<script lang="ts">
	import type { HarvestDay } from '../../core/plan.ts';
	import type { Season } from '../../core/types.ts';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import Month from './Month.svelte';
	import { harvestDayText, shortGold } from './plan-text.ts';

	/** The days when you harvest: what you pick, and what it sells for. */
	let { season, plantDay, harvests }: { season: Season; plantDay: number; harvests: HarvestDay[] } = $props();

	/** More pictures than this do not fit in a day. */
	const MOST_PICTURES = 2;
	const speedOn = ({ picked }: HarvestDay) => picked.find(({ speedGro }) => speedGro)?.speedGro;
	const harvestOn = (day: number) => harvests.find((harvest) => harvest.day === day);
</script>

<Month {season} label="Your harvests in {season}">
	{#snippet cell(day)}
		{const harvest = $derived(harvestOn(day))}
		<span class={['month__day', harvest && 'month__day--full', day === plantDay && 'harvest--plant']}>
			<span class="month__number">{day}</span>
			{#if harvest}
				{const speedGro = $derived(speedOn(harvest))}
				{#if speedGro}<span class="harvest__speed" aria-hidden="true"><ItemPicture item={speedGro} size="1rem" /></span>{/if}
				<span class="harvest" aria-hidden="true">
					<span class="harvest__pictures">
						{#each harvest.picked.slice(0, MOST_PICTURES) as { crop } (crop.id)}<ItemPicture item={crop} size="1.25rem" />{/each}
					</span>
					<span class="harvest__gold">{shortGold(harvest.gold)}</span>
				</span>
				<span class="visually-hidden">{harvestDayText(harvest)}</span>
			{:else if day === plantDay}
				<span class="harvest__plant">Plant</span>
			{/if}
		</span>
	{/snippet}
</Month>

<style>
	.harvest--plant {
		box-shadow: inset 0 0 0 var(--pixel) var(--gold);
	}

	/* Across from the number of the day. */
	.harvest__speed {
		position: absolute;
		top: 0.1rem;
		inset-inline-end: 0.15rem;
		line-height: 0;
	}

	.harvest {
		display: grid;
		justify-items: center;
	}

	.harvest__pictures {
		display: flex;
	}

	.harvest__gold,
	.harvest__plant {
		font-size: 0.75rem;
		font-weight: 700;
		line-height: 1.2;
	}
</style>
