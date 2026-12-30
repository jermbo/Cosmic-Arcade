<script lang="ts">
	import { buildingsUsing } from '../../core/buildings.ts';
	import { fansOf, itemById, recipesUsing } from '../../core/data.ts';
	import { onlySourceOf, sourcesOf } from '../../core/goods.ts';
	import type { Item } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import BuildingRow from '../parts/BuildingRow.svelte';
	import Fold from '../parts/Fold.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import RowList from '../parts/RowList.svelte';
	import { goldText } from '../season/plan-text.ts';
	import SkillChips from './SkillChips.svelte';
	import { sourceText } from './worth-text.ts';

	/** What this item is made from, and what it makes. `seed` is the seed of a crop: its recipes count too. `known` are goods that the page already shows. */
	let { item, seed, known }: { item: Item; seed?: Item; known: Item[] } = $props();

	const sources = $derived(sourcesOf(item, store.plan.skills));
	/** The page shows a good from one thing as a way in three steps. */
	const parts = $derived(onlySourceOf(item) ? [] : (item.ingredients ?? []).map((part) => ({ part, made: itemById.get(part.item)! })));
	const uses = $derived([...new Set([...recipesUsing(item.id), ...(seed ? recipesUsing(seed.id) : [])])].filter((made) => !known.includes(made)));
	const homes = $derived(buildingsUsing(item.id));
	const loversOf = (made: Item) => fansOf(made.id).loves.map((villager) => villager.name).join(', ');
</script>

{#if sources.length > 0}
	<Fold id="make-it-from" title={item.machine ? 'Make it from' : 'Comes from'} count={sources.length}>
		{#if item.sellPrice === null && item.bonuses}<div class="fold__note"><SkillChips skills={item.bonuses} /></div>{/if}
		<RowList entries={sources} key={({ from }) => from.id}>
			{#snippet row({ from, way })}
				<ItemRow item={from}><span class="soft">{sourceText(way)}</span></ItemRow>
			{/snippet}
		</RowList>
	</Fold>
{:else if parts.length > 0}
	<Fold id="made-from" title="Made from" count={parts.length}>
		<RowList entries={parts} key={({ part }) => part.item}>
			{#snippet row({ part, made })}
				<ItemRow item={made}><span class="soft">{part.count} needed</span></ItemRow>
			{/snippet}
		</RowList>
	</Fold>
{:else if item.ingredientsNote}
	<section class="panel panel--padded note">
		<h2>Made from</h2>
		<p>{item.ingredientsNote}</p>
	</section>
{/if}

{#if uses.length > 0}
	<Fold id="used-for" title="Used to make" count={uses.length} isOpen={seed !== undefined}>
		<RowList entries={uses} key={(made) => made.id}>
			{#snippet row(made)}
				{const lovers = $derived(loversOf(made))}
				<ItemRow item={made}>
					<span class="soft small">{made.sellPrice === null ? made.kind : `${made.kind}, sells for ${goldText(made.sellPrice)}`}</span>
					{#if lovers}<span class="lovers small"><span class="visually-hidden">Loved by</span><span aria-hidden="true">♥</span> {lovers}</span>{/if}
				</ItemRow>
			{/snippet}
		</RowList>
	</Fold>
{/if}

{#if homes.length > 0}
	<Fold id="used-to-build" title="Used to build" count={homes.length} isOpen={false}>
		<RowList entries={homes} key={(building) => building.id}>{#snippet row(building)}<BuildingRow {building} />{/snippet}</RowList>
	</Fold>
{/if}

<style>
	.note {
		display: grid;
		gap: 0.6rem;
	}

	.lovers {
		color: var(--heart);
		font-weight: 600;
	}
</style>
