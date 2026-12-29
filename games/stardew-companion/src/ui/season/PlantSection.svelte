<script lang="ts">
	import { DAYS_IN_SEASON, plantsIn } from '../../core/seasons.ts';
	import type { Plant } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import Fold from '../parts/Fold.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import RowList from '../parts/RowList.svelte';
	import { growthText } from '../growth-text.ts';
	import WildFood from './WildFood.svelte';

	const season = $derived(store.season);
	const { crops, trees } = $derived(plantsIn(season));

	function limitOf({ days, lastDay }: Plant): string {
		if (lastDay === null) return `Too slow for ${season}`;
		if (days === null || lastDay === 'any') return `Any day in ${season}`;
		return `Plant by day ${lastDay}`;
	}

	const growthOf = ({ growth }: Item) => (growth?.days ? `${growthText(growth)} to grow` : 'Growing time varies');
</script>

<Fold id="seeds" title="Seeds to plant" count={crops.length}>
	<p class="fold__note soft">The last day to plant and still harvest once. Fertilizer is not counted.</p>
	<RowList entries={crops} key={(plant) => plant.item.id}>
		{#snippet row(plant)}
			<ItemRow item={plant.item} detail={plant.item.source ?? undefined}>
				<span class="wrap tags">
					<span class={['tag', typeof plant.lastDay === 'number' && plant.lastDay < DAYS_IN_SEASON && 'tag--need', plant.lastDay === null && 'tag--special']}>{limitOf(plant)}</span>
					<span class="tag">{growthOf(plant.item)}</span>
				</span>
			</ItemRow>
		{/snippet}
	</RowList>
</Fold>

<WildFood />

{#if trees.length > 0}
	<Fold id="trees" title="Trees with fruit in {season}" count={trees.length}>
		<RowList entries={trees} key={(item) => item.id}>
			{#snippet row(item)}
				<ItemRow {item} detail={item.source ?? undefined}><span class="wrap tags"><span class="tag">{growthOf(item)}</span></span></ItemRow>
			{/snippet}
		</RowList>
	</Fold>
{/if}
