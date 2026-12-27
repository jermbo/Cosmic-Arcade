<script lang="ts">
	import { specialIn, wildIn } from '../../core/seasons.ts';
	import { store } from '../../state/save.svelte.ts';
	import Fold from '../parts/Fold.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import RowList from '../parts/RowList.svelte';
	import NeedTags from './NeedTags.svelte';

	const season = $derived(store.season);
	const wild = $derived(wildIn(season));
</script>

<Fold id="wild-food" title="Wild food" count={wild.now.length}>
	<RowList entries={wild.now} key={(item) => item.id}>
		{#snippet row(item)}
			{const special = $derived(specialIn(item, season))}
			<ItemRow {item} detail={item.source ?? undefined}>
				<span class="wrap tags">
					{#if special}<span class="tag tag--special">{special}</span>{/if}
					<NeedTags {item} />
				</span>
			</ItemRow>
		{/snippet}
	</RowList>
</Fold>
{#if wild.always.length > 0}
	<Fold id="wild-all-year" title="Wild food of all seasons" count={wild.always.length} isOpen={false}>
		<RowList entries={wild.always} key={(item) => item.id}>{#snippet row(item)}<ItemRow {item} />{/snippet}</RowList>
	</Fold>
{/if}
