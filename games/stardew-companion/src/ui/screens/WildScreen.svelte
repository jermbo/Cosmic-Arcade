<script lang="ts">
	import { plantsIn } from '../../core/seasons.ts';
	import { store } from '../../state/save.svelte.ts';
	import { growthText } from '../growth-text.ts';
	import Fold from '../parts/Fold.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import RowList from '../parts/RowList.svelte';
	import WildFood from '../season/WildFood.svelte';

	const season = $derived(store.season);
	const trees = $derived(plantsIn(season).trees);
</script>

<div class="stack">
	<PageHead title="Wild food and trees"><p class="soft">What you can pick up outside in {season}.</p></PageHead>
	<WildFood />
	{#if trees.length > 0}
		<Fold id="trees" title="Trees with fruit in {season}" count={trees.length}>
			<RowList entries={trees} key={(item) => item.id}>
				{#snippet row(item)}
					<ItemRow {item} detail={item.source ?? undefined}>
						{#if item.growth?.days}<span class="wrap tags"><span class="tag">{growthText(item.growth)} to grow</span></span>{/if}
					</ItemRow>
				{/snippet}
			</RowList>
		</Fold>
	{/if}
</div>
