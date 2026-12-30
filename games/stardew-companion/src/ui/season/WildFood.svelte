<script lang="ts">
	import { specialIn } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import Fold from '../parts/Fold.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import RowList from '../parts/RowList.svelte';
	import NeedTags from './NeedTags.svelte';

	/** `now` is what only some seasons have. */
	let { now, always, words }: { now: Item[]; always: Item[]; words: string } = $props();
	const season = $derived(store.season);
</script>

{#if now.length > 0}
	<Fold id="wild-food" title="Wild food" count={now.length} isFound={words !== ''}>
		<RowList entries={now} key={(item) => item.id} isWide>
			{#snippet row(item)}
				{const special = $derived(specialIn(item, season))}
				<ItemRow {item} {words} detail={item.source ?? undefined}>
					<span class="wrap tags">
						{#if special}<span class="tag tag--special">{special}</span>{/if}
						<NeedTags {item} />
					</span>
				</ItemRow>
			{/snippet}
		</RowList>
	</Fold>
{/if}
{#if always.length > 0}
	<Fold id="wild-all-year" title="Wild food of all seasons" count={always.length} isOpen={false} isFound={words !== ''}>
		<RowList entries={always} key={(item) => item.id} isWide>{#snippet row(item)}<ItemRow {item} {words} />{/snippet}</RowList>
	</Fold>
{/if}
