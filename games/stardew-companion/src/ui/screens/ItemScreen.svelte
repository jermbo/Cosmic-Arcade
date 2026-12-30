<script lang="ts">
	import { onMount } from 'svelte';
	import { pageItemOf, seedOf } from '../../core/crops.ts';
	import { itemById, wikiUrl } from '../../core/data.ts';
	import { needsFor } from '../../core/farm.ts';
	import type { Need } from '../../core/farm.ts';
	import { waysToSell } from '../../core/goods.ts';
	import { hasSeasons } from '../../core/seasons.ts';
	import { priceWith } from '../../core/skills.ts';
	import type { Item } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { rememberItem } from '../../state/view.svelte.ts';
	import { checkTask } from '../check-off.ts';
	import { growthText } from '../growth-text.ts';
	import CropPath from '../item/CropPath.svelte';
	import GiftSection from '../item/GiftSection.svelte';
	import MakeSection from '../item/MakeSection.svelte';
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
	const farm = $derived(store.farm);
	const needs = $derived(item ? needsFor(farm, item.id) : []);
	const ways = $derived(item ? waysToSell(item, store.plan) : []);
	const goods = $derived(ways.map((way) => way.item).filter((good) => good !== item));
	const facts = $derived(item ? listFacts(item) : []);

	// Every item opens its own screen, so once is enough.
	onMount(() => {
		if (item) rememberItem(item.id);
	});

	/** The way of a crop and the list of prices have their own sections. */
	function listFacts(shown: Item): { label: string; text: string }[] {
		const facts: [string, string | null | undefined][] = [
			['Place', shown.catch?.place],
			['Time', shown.catch?.time],
			['Weather', shown.catch?.weather],
			['Grows in', shown.growth && growthText(shown.growth)],
			['Made in', shown.machine && itemById.get(shown.machine)?.name],
			['Takes', shown.machineTime],
			['Recipe from', shown.recipe],
			['Sells for', ways.length > 0 ? null : priceText(shown)],
		];
		return facts.flatMap(([label, text]) => (text ? [{ label, text }] : []));
	}

	function priceText({ sellPrice, sellNote, bonus }: Item): string | undefined {
		if (sellPrice === null) return sellNote;
		const price = priceWith(sellPrice, bonus, store.plan);
		return `${goldText(price)}${price > sellPrice ? ` with ${bonus === 'tiller' ? 'Tiller' : 'Artisan'}` : ''}`;
	}

	function toggle(need: Need, box: Element) {
		if (farm) checkTask(farm, need.bundle, need.task.key, box);
	}

	const needKey = (need: Need) => `${need.bundle.id} ${need.task.key}`;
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

		<div class={['grid', ways.length > 0 && 'item__plant']}>
			{#if seed}
				<CropPath crop={item} {seed} />
			{:else}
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
			{/if}

			{#if ways.length > 0}<div class="item__worth"><WorthSection plant={item} {ways} /></div>{/if}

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

			<GiftSection {item} {goods} />
			<MakeSection {item} {seed} known={goods} />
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

	/* The prices get a column of their own. The last row takes the room that is left, so the other parts stay together. */
	@container page (width > 44rem) {
		.item__plant {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-template-rows: auto auto auto 1fr;
		}

		.item__plant > :global(*) {
			grid-column: 1;
		}

		.item__plant > .item__worth {
			grid-column: 2;
			grid-row: 1 / span 4;
		}
	}
</style>
