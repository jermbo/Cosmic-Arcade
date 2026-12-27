<script lang="ts">
	import { isRodFish, plantsIn, specialIn, wantedIn } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import ItemRow from '../parts/ItemRow.svelte';
	import RowList from '../parts/RowList.svelte';
	import { fishText } from './fish-text.ts';
	import NeedTags from './NeedTags.svelte';
	import SkyTag from './SkyTag.svelte';

	const season = $derived(store.season);
	const wanted = $derived(wantedIn(store.farm, season));
	const lastDays = $derived(new Map(plantsIn(season).crops.map(({ item, lastDay }) => [item.id, lastDay])));

	/** A crop has to go in the ground in time. */
	function plantBy(item: Item): number | null {
		const day = item.seed ? lastDays.get(item.seed) : undefined;
		return typeof day === 'number' ? day : null;
	}
</script>

{#if !store.farm}
	<div class="panel panel--padded stack">
		<p>Add your farm to see what your bundles still need in {season}.</p>
		<p><a class="button button--main" href={link('farm-new')}>Add my farm</a></p>
	</div>
{:else if wanted.length === 0}
	<p class="panel panel--padded">Your bundles need nothing more that only {season} has.</p>
{:else}
	<p class="soft">What {store.farm.name} still needs, of the things that change with the seasons.</p>
	<RowList entries={wanted} key={({ item }) => item.id}>
		{#snippet row({ item })}
			{const day = $derived(plantBy(item))}
			{const special = $derived(specialIn(item, season))}
			<ItemRow {item} detail={isRodFish(item) ? fishText(item) : (item.source ?? undefined)}>
				<span class="wrap tags">
					<NeedTags {item} />
					{#if isRodFish(item)}<SkyTag fish={item} />{/if}
					{#if day}<span class="tag">Plant by day {day}</span>{/if}
					{#if special}<span class="tag tag--special">{special}</span>{/if}
				</span>
			</ItemRow>
		{/snippet}
	</RowList>
{/if}
