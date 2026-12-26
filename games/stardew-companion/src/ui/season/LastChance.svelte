<script lang="ts">
	import { isRodFish } from '../../core/seasons.ts';
	import type { Leaving } from '../../core/seasons.ts';
	import { SEASONS } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import ItemRow from '../parts/ItemRow.svelte';
	import RowList from '../parts/RowList.svelte';
	import { fishText } from './fish-text.ts';
	import NeedTags from './NeedTags.svelte';
	import SkyTag from './SkyTag.svelte';

	/** What is gone or harder to get after this season. */
	let { leaving }: { leaving: Leaving[] } = $props();
	const season = $derived(store.season);
	const next = $derived(SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length]);

	/** "Gone until spring", or "In winter: only with a Rain Totem". */
	function changeOf({ then, back }: Leaving): string {
		if (then) return `In ${next}: ${then.charAt(0).toLowerCase()}${then.slice(1)}`;
		return `Gone until ${back === season ? `next ${season}` : back}`;
	}
</script>

<section class="stack">
	<div>
		<h2>Get these before {season} ends</h2>
		<p class="soft">They are gone or harder to get in {next}.</p>
	</div>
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
</section>
