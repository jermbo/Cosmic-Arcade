<script lang="ts">
	import { DAYS_IN_SEASON, plantsIn } from '../../core/seasons.ts';
	import type { Plant } from '../../core/seasons.ts';
	import { store } from '../../state/save.svelte.ts';
	import ItemRow from '../parts/ItemRow.svelte';
	import RowList from '../parts/RowList.svelte';
	import WildFood from './WildFood.svelte';

	const season = $derived(store.season);
	const { crops, trees } = $derived(plantsIn(season));

	function limitOf({ days, lastDay }: Plant): string {
		if (lastDay === null) return `Too slow for ${season}`;
		if (days === null || lastDay === 'any') return `Any day in ${season}`;
		return `Plant by day ${lastDay}`;
	}

	/** The wiki has some words here that are not a number, such as "Varies". */
	const growthOf = ({ item, days }: Plant) => (days === null ? 'Growing time varies' : `${item.growth!.toLowerCase()} to grow`);
</script>

<section class="stack">
	<div>
		<h2>Seeds to plant</h2>
		<p class="soft">The last day to plant and still harvest once. Fertilizer is not counted.</p>
	</div>
	<RowList entries={crops} key={(plant) => plant.item.id}>
		{#snippet row(plant)}
			<ItemRow item={plant.item} detail={plant.item.source ?? undefined}>
				<span class="wrap tags">
					<span class="tag" class:tag--need={typeof plant.lastDay === 'number' && plant.lastDay < DAYS_IN_SEASON} class:tag--special={plant.lastDay === null}>{limitOf(plant)}</span>
					<span class="tag">{growthOf(plant)}</span>
				</span>
			</ItemRow>
		{/snippet}
	</RowList>
</section>

<WildFood />

{#if trees.length > 0}
	<section class="stack">
		<h2>Trees with fruit in {season}</h2>
		<RowList entries={trees} key={(item) => item.id}>
			{#snippet row(item)}
				<ItemRow {item} detail={item.source ?? undefined}><span class="wrap tags"><span class="tag">{item.growth} to grow</span></span></ItemRow>
			{/snippet}
		</RowList>
	</section>
{/if}
