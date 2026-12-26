<script lang="ts">
	import { onMount } from 'svelte';
	import { fansOf, itemById, recipesUsing, wikiUrl } from '../../core/data.ts';
	import type { Item, ItemCount } from '../../core/types.ts';
	import { needsFor } from '../../core/farm.ts';
	import { hasSeasons } from '../../core/seasons.ts';
	import type { Need } from '../../core/farm.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { rememberItem } from '../../state/view.svelte.ts';
	import CheckRow from '../parts/CheckRow.svelte';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import RowList from '../parts/RowList.svelte';
	import SeasonTags from '../parts/SeasonTags.svelte';
	import VillagerChip from '../parts/VillagerChip.svelte';
	import YearStrip from '../season/YearStrip.svelte';
	import { checkTask } from '../check-off.ts';
	import { taskAmount } from '../task-text.ts';

	let { id }: { id: string } = $props();

	const item = $derived(itemById.get(id));
	const farm = $derived(store.farm);
	const needs = $derived(needsFor(farm, id));
	const fans = $derived(fansOf(id));
	const uses = $derived(recipesUsing(id));
	const facts = $derived(item ? listFacts(item) : []);

	// Every item opens its own screen, so once is enough.
	onMount(() => {
		if (item) rememberItem(id);
	});

	function listFacts(shown: Item): { label: string; text: string }[] {
		const price = shown.sellPrice !== null ? `${shown.sellPrice.toLocaleString('en')}g` : shown.sellNote;
		const facts: [string, string | null | undefined][] = [
			['Place', shown.catch?.place],
			['Time', shown.catch?.time],
			['Weather', shown.catch?.weather],
			['Grows in', shown.growth],
			['Made in', shown.machine && itemById.get(shown.machine)?.name],
			['Takes', shown.machineTime],
			['Recipe from', shown.recipe],
			['Sells for', price],
		];
		return facts.flatMap(([label, text]) => (text ? [{ label, text }] : []));
	}

	function toggle(need: Need, box: Element) {
		if (farm) checkTask(farm, need.bundle, need.task.key, box);
	}

	const needKey = (need: Need) => `${need.bundle.id} ${need.task.key}`;
	const ingredientsOf = (shown: Item) => (shown.ingredients ?? []).flatMap((part: ItemCount) => ({ part, made: itemById.get(part.item)! }));
</script>

{#if !item}
	<PageHead title="This item is not here"><p class="soft">The link may be old. Try a search.</p></PageHead>
{:else}
	<div class="stack">
		<PageHead title={item.name}>
			{#snippet picture()}<span class="item__slot panel" data-part="picture"><ItemPicture {item} size="4rem" /></span>{/snippet}
			{#if item.kind !== 'Item'}<p class="soft">{item.kind}</p>{/if}
		</PageHead>

		{#if hasSeasons(item)}<YearStrip {item} />{/if}

		<div class="grid">
			<section class="panel panel--padded item__part">
				<h2>Where to get it</h2>
				<p>{item.source ?? "The wiki doesn't say."}</p>
				{#if item.seasons && !hasSeasons(item)}<SeasonTags seasons={item.seasons} />{/if}
				{#if facts.length > 0}
					<dl class="item__facts">
						{#each facts as { label, text } (label)}<div class="item__fact"><dt class="soft">{label}</dt><dd>{text}</dd></div>{/each}
					</dl>
				{/if}
			</section>

			{#if needs.length > 0}
				<section class="item__part">
					<h2>{farm ? `Bundles on ${farm.name}` : 'Bundles that need it'}</h2>
					<RowList entries={needs} key={needKey}>
						{#snippet row(need)}
							{#snippet bundleLink()}
								<a class="item__bundle" href={link('bundles', farm ? need.bundle.id : undefined)}>
									<span><strong class="task__name">{need.bundle.name}</strong> <span class="soft">{taskAmount(need.task)}</span></span>
									{#if need.isComplete}<span class="tag tag--done">Bundle done</span>{/if}
								</a>
							{/snippet}
							{#if farm}
								<CheckRow checked={need.isDone} isDim={need.isComplete} label="{item.name} for {need.bundle.name}" onchange={(box) => toggle(need, box)}>{@render bundleLink()}</CheckRow>
							{:else}
								<div class="item__bundle-only">{@render bundleLink()}</div>
							{/if}
						{/snippet}
					</RowList>
				</section>
			{/if}

			{#if fans.universal || fans.loves.length > 0 || fans.likes.length > 0}
				<section class="panel panel--padded item__part">
					{#if fans.loves.length > 0}
						<h2><span class="item__heart" aria-hidden="true">♥</span> Loved by</h2>
						<div class="wrap">{#each fans.loves as villager (villager.id)}<VillagerChip {villager} />{/each}</div>
					{/if}
					{#if fans.universal}
						<h2>Almost everyone {fans.universal} it</h2>
						{#if fans.not.length > 0}
							<p class="soft">But not these villagers:</p>
							<div class="wrap">{#each fans.not as villager (villager.id)}<VillagerChip {villager} />{/each}</div>
						{/if}
					{/if}
					{#if fans.likes.length > 0}
						<h2>Liked by</h2>
						<div class="wrap">{#each fans.likes as villager (villager.id)}<VillagerChip {villager} />{/each}</div>
					{/if}
				</section>
			{/if}

			{#if item.ingredients}
				<section class="item__part">
					<h2>Made from</h2>
					<RowList entries={ingredientsOf(item)} key={({ part }) => part.item}>
						{#snippet row({ part, made })}
							<ItemRow item={made}><span class="soft">{part.count === 1 ? '1 needed' : `${part.count} needed`}</span></ItemRow>
						{/snippet}
					</RowList>
				</section>
			{:else if item.ingredientsNote}
				<section class="panel panel--padded item__part">
					<h2>Made from</h2>
					<p>{item.ingredientsNote}</p>
				</section>
			{/if}

			{#if uses.length > 0}
				<details class="panel item__uses">
					<summary class="item__summary"><h2>Used to make {uses.length} {uses.length === 1 ? 'thing' : 'things'}</h2></summary>
					{#each uses as made (made.id)}<ItemRow item={made} />{/each}
				</details>
			{/if}
		</div>

		<p><a class="button button--plain" href={wikiUrl(item.page ?? item.name)} target="_blank" rel="noreferrer">Open on the wiki <span aria-hidden="true">↗</span></a></p>
	</div>
{/if}

<style>
	.item__slot {
		flex: none;
		display: grid;
		place-items: center;
		width: 5rem;
		height: 5rem;
	}

	.item__part {
		display: grid;
		gap: 0.6rem;
		justify-items: stretch;
	}

	.item__facts {
		display: grid;
		gap: 0.35rem;
	}

	.item__fact {
		display: grid;
		grid-template-columns: 6.5rem 1fr;
		gap: 0.5rem;
	}

	.item__heart {
		color: var(--heart);
	}

	.item__bundle {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.25rem 0.75rem;
		min-height: 3.25rem;
		padding: 0.4rem 0.75rem 0.4rem 0;
		color: inherit;
		text-decoration: none;
	}

	.item__bundle-only {
		padding-inline-start: 1rem;
	}

	.item__summary {
		display: flex;
		align-items: center;
		min-height: 3.25rem;
		padding: 0.5rem 1rem;
		cursor: pointer;
	}

	.item__summary::before {
		content: '▸';
		margin-inline-end: 0.6rem;
	}

	.item__uses[open] .item__summary::before {
		content: '▾';
	}

	.item__summary::-webkit-details-marker {
		display: none;
	}
</style>
