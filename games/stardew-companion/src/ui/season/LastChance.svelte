<script lang="ts">
	import { isRodFish } from '../../core/seasons.ts';
	import type { Leaving } from '../../core/seasons.ts';
	import { SEASONS } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import Fold from '../parts/Fold.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import RowList from '../parts/RowList.svelte';
	import { fishText } from './fish-text.ts';
	import NeedTags from './NeedTags.svelte';
	import SkyTag from './SkyTag.svelte';

	/** What is gone or harder to get after this season. */
	let { leaving, isFound = false }: { leaving: Leaving[]; isFound?: boolean } = $props();
	const season = $derived(store.season);
	const next = $derived(SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length]);

	/** "Gone until spring", or "In winter: only with a Rain Totem". */
	function changeOf({ then, back }: Leaving): string {
		if (then) return `In ${next}: ${then.charAt(0).toLowerCase()}${then.slice(1)}`;
		return `Gone until ${back === season ? `next ${season}` : back}`;
	}
</script>

<Fold id="last-chance" title="Get these before {season} ends" count={leaving.length} {isFound}>
	<p class="fold__note soft">They are gone or harder to get in {next}.</p>
	<RowList entries={leaving} key={({ item }) => item.id}>
		{#snippet row(entry)}
			<ItemRow item={entry.item} detail={isRodFish(entry.item) ? fishText(entry.item) : (entry.item.source ?? undefined)}>
				<span class="wrap tags">
					<NeedTags item={entry.item} />
					{#if isRodFish(entry.item)}<SkyTag fish={entry.item} />{/if}
					<span class="tag tag--special">{changeOf(entry)}</span>
				</span>
			</ItemRow>
		{/snippet}
	</RowList>
</Fold>
