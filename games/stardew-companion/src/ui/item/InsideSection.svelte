<script lang="ts">
	import { getItems } from '../../core/data.ts';
	import { priceWith, skillsFor } from '../../core/skills.ts';
	import type { Item } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import Fold from '../parts/Fold.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import RowList from '../parts/RowList.svelte';
	import { goldText } from '../season/plan-text.ts';
	import SkillChips from './SkillChips.svelte';

	/** What can be in a geode, the most gold first. */
	let { geode }: { geode: Item } = $props();

	const inside = $derived(
		getItems(geode.contains ?? [])
			.map((item) => ({ item, gold: item.sellPrice === null ? null : priceWith(item.sellPrice, item.bonuses, store.plan.skills) }))
			.sort((a, b) => (b.gold ?? 0) - (a.gold ?? 0)),
	);
</script>

{#if inside.length > 0}
	<Fold id="inside" title="Can be inside" count={inside.length}>
		<div class="fold__note"><SkillChips skills={skillsFor(inside.map(({ item }) => item))} /></div>
		<RowList entries={inside} key={({ item }) => item.id}>
			{#snippet row({ item, gold })}
				<ItemRow {item}><span class="soft">{gold === null ? item.kind : `${item.kind}, sells for ${goldText(gold)}`}</span></ItemRow>
			{/snippet}
		</RowList>
	</Fold>
{/if}
