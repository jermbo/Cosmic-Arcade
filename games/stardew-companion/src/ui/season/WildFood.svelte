<script lang="ts">
	import { specialIn, wildIn } from '../../core/seasons.ts';
	import { store } from '../../state/save.svelte.ts';
	import ItemRow from '../parts/ItemRow.svelte';
	import RowList from '../parts/RowList.svelte';
	import AllYear from './AllYear.svelte';
	import NeedTags from './NeedTags.svelte';

	const season = $derived(store.season);
	const wild = $derived(wildIn(season));
</script>

<section class="stack">
	<h2>Wild food</h2>
	<RowList entries={wild.now} key={(item) => item.id}>
		{#snippet row(item)}
			{@const special = specialIn(item, season)}
			<ItemRow {item} detail={item.source ?? undefined}>
				<span class="wrap tags">
					{#if special}<span class="tag tag--special">{special}</span>{/if}
					<NeedTags {item} />
				</span>
			</ItemRow>
		{/snippet}
	</RowList>
	<AllYear items={wild.always} />
</section>
