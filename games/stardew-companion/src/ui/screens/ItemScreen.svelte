<script lang="ts">
	import { onMount } from 'svelte';
	import { animalsGiving } from '../../core/animals.ts';
	import { pageItemOf, seedOf } from '../../core/crops.ts';
	import { itemById, wikiUrl } from '../../core/data.ts';
	import { needsFor } from '../../core/farm.ts';
	import type { Need } from '../../core/farm.ts';
	import { onlySourceOf, waysToSell } from '../../core/goods.ts';
	import { hasSeasons } from '../../core/seasons.ts';
	import { readSourceParts } from '../../core/sources.ts';
	import type { Item } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { rememberItem } from '../../state/view.svelte.ts';
	import { checkTask } from '../check-off.ts';
	import { recipeText } from '../craft/recipe-text.ts';
	import { growthText } from '../growth-text.ts';
	import AnimalPath from '../item/AnimalPath.svelte';
	import CropPath from '../item/CropPath.svelte';
	import GiftSection from '../item/GiftSection.svelte';
	import InsideSection from '../item/InsideSection.svelte';
	import MadePath from '../item/MadePath.svelte';
	import MakeSection from '../item/MakeSection.svelte';
	import SpeedSection from '../item/SpeedSection.svelte';
	import SourceText from '../item/SourceText.svelte';
	import WorthSection from '../item/WorthSection.svelte';
	import CheckRow from '../parts/CheckRow.svelte';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import RowList from '../parts/RowList.svelte';
	import SeasonTags from '../parts/SeasonTags.svelte';
	import { goldText } from '../season/plan-text.ts';
	import YearStrip from '../season/YearStrip.svelte';
	import { taskAmount } from '../task-text.ts';

	/** The page of an item. The address of a seed opens the page of its crop. */
	let { id }: { id: string } = $props();

	const asked = $derived(itemById.get(id));
	const item = $derived(asked && pageItemOf(asked));
	const seed = $derived(item && seedOf(item));
	const animals = $derived(item ? animalsGiving(item) : []);
	const madeFrom = $derived(item ? onlySourceOf(item) : null);
	/** The page starts with three steps to the item. Then the sources are a small line. */
	const hasOwnSteps = $derived(madeFrom !== null || animals.length > 0);
	const farm = $derived(store.farm);
	const needs = $derived(item ? needsFor(farm, item.id) : []);
	const ways = $derived(item ? waysToSell(item, store.plan.skills) : []);
	const goods = $derived(ways.map((way) => way.item).filter((good) => good !== item));
	const facts = $derived(item ? listFacts(item) : []);

	// Every item opens its own screen, so once is enough.
	onMount(() => {
		if (item) rememberItem(item.id);
	});

	/** The steps to a good and the list of prices have their own sections. */
	function listFacts(shown: Item): { label: string; text: string }[] {
		const facts: [string, string | null | undefined][] = [
			['Place', shown.catch?.place === shown.source ? null : shown.catch?.place],
			['Time', shown.catch?.time],
			['Weather', shown.catch?.weather],
			['Grows in', shown.growth && growthText(shown.growth)],
			['Made in', madeFrom ? null : itemById.get(shown.machine ?? '')?.name],
			['Takes', madeFrom ? null : shown.machineTime],
			['Recipe', shown.recipe && recipeText(shown.recipe)],
			['Sells for', ways.length > 0 ? null : shown.sellPrice === null ? shown.sellNote : goldText(shown.sellPrice)],
		];
		return facts.flatMap(([label, text]) => (text ? [{ label, text }] : []));
	}

	/** The steps already show the animal and the machine, so a source with nothing else says nothing new. */
	function isInSteps(source: string): boolean {
		const machine = item?.machine && itemById.get(item.machine);
		return readSourceParts(source).every((part) => /^(, | • | or )$/.test(part.text) || (part.animal && animals.includes(part.animal)) || (part.item && part.item === machine));
	}

	function toggle(need: Need, box: Element) {
		if (farm) checkTask(farm, need.bundle, need.task.key, box);
	}

	const needKey = (need: Need) => `${need.bundle.id} ${need.task.key}`;
</script>

{#snippet whereToGet(shown: Item)}
	{#if hasOwnSteps}
		{#if shown.source && !isInSteps(shown.source)}<p class="small"><strong>Where to get it:</strong> <span class="soft"><SourceText source={shown.source} /></span></p>{/if}
	{:else}
		<p>{#if shown.source}<SourceText source={shown.source} />{:else}The wiki doesn't say.{/if}</p>
	{/if}
	{#if shown.seasons && !hasSeasons(shown)}<SeasonTags seasons={shown.seasons} />{/if}
	{#if facts.length > 0}
		<dl class="item__facts">
			{#each facts as { label, text } (label)}<div class="item__fact"><dt class="soft">{label}</dt><dd>{text}</dd></div>{/each}
		</dl>
	{/if}
{/snippet}

{#if !item}
	<PageHead title="This item is not here"><p class="soft">The link may be old. Try a search.</p></PageHead>
{:else}
	<div class="stack">
		<PageHead title={item.name}>
			{#snippet picture()}<span class="item__slot panel" data-part="picture"><ItemPicture {item} size="4rem" /></span>{/snippet}
			{#if item.kind !== 'Item'}<p class="soft">{item.kind}</p>{/if}
		</PageHead>

		{#if hasSeasons(item)}<YearStrip {item} />{/if}

		<div class={['grid', ways.length > 0 && 'item__priced']}>
			<div class="stack">
				{#if seed}
					<CropPath crop={item} {seed} />
				{:else if madeFrom}
					<MadePath good={item} source={madeFrom}>{@render whereToGet(item)}</MadePath>
				{:else if animals.length > 0}
					{#each animals as animal, at (animal.id)}
						<AnimalPath {animal} {item}>{#if at === animals.length - 1}{@render whereToGet(item)}{/if}</AnimalPath>
					{/each}
				{:else}
					<section class="panel panel--padded item__part">
						<h2>Where to get it</h2>
						{@render whereToGet(item)}
					</section>
				{/if}
			</div>

			{#if ways.length > 0}<div class="item__worth"><WorthSection thing={item} {ways} /></div>{/if}

			<div class="stack item__rest">
				{#if seed}<SpeedSection crop={item} {seed} />{/if}
				{#if needs.length > 0}
					<section class="item__part">
						<h2>{farm ? `Bundles on ${farm.name}` : 'Bundles that need it'}</h2>
						<RowList entries={needs} key={needKey}>
							{#snippet row(need)}
								{#snippet bundleLink()}
									<a class="item__bundle" href={link('bundles', need.bundle.id)}>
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

				<GiftSection {item} {goods} />
				<InsideSection geode={item} />
				<MakeSection {item} {seed} known={goods} />
			</div>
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

	.item__rest:not(:has(> *)) {
		display: none;
	}

	/* The prices get a column of their own, next to all the other parts. */
	@container page (width > 44rem) {
		.item__priced {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-template-rows: auto 1fr;
		}

		.item__priced > .item__worth {
			grid-column: 2;
			grid-row: 1 / span 2;
		}
	}
</style>
