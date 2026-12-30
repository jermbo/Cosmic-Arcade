<script lang="ts">
	import { animalsIn, buildingById, buildings, chainOf, totalOf } from '../../core/buildings.ts';
	import { itemById, wikiUrl } from '../../core/data.ts';
	import type { Building } from '../../core/types.ts';
	import Materials from '../craft/Materials.svelte';
	import { builderText, buildingNote, daysText } from '../craft/recipe-text.ts';
	import AnimalRow from '../parts/AnimalRow.svelte';
	import BuildingPicture from '../parts/BuildingPicture.svelte';
	import BuildingRow from '../parts/BuildingRow.svelte';
	import Fold from '../parts/Fold.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import RowList from '../parts/RowList.svelte';
	import { goldText } from '../season/plan-text.ts';

	/** The page of a building: what it takes, and what comes before and after it. */
	let { id }: { id: string } = $props();

	const building = $derived(buildingById.get(id));
	const chain = $derived(building ? chainOf(building) : []);
	const before = $derived(chain.slice(0, -1));
	const total = $derived(totalOf(chain));
	const next = $derived(buildings.filter(({ upgradeOf }) => upgradeOf === id));
	const living = $derived(building ? animalsIn(building) : []);
	const materials = $derived(building ? building.materials.map(({ item, count }) => ({ item: itemById.get(item)!, count })) : []);
	const keyOf = (shown: Building) => shown.id;
</script>

{#if !building}
	<PageHead title="This building is not here"><p class="soft">The link may be old. Try a search.</p></PageHead>
{:else}
	<div class="stack">
		<PageHead title={building.name}>
			{#snippet picture()}<span class="building__slot panel" data-part="picture"><BuildingPicture {building} size="4rem" /></span>{/snippet}
			<p class="soft">{buildingNote(building)}</p>
		</PageHead>

		<div class="grid">
			<div class="stack">
				<section class="panel">
					<div class="building__cost">
						<h2>What it takes</h2>
						<p class="building__gold"><PixelIcon name="coin" size={28} /><strong>{goldText(building.price)}</strong></p>
						<p class="soft small">{builderText(building)}. {daysText(building)}.</p>
					</div>
					{#if materials.length > 0}
						<div class="building__things">
							<RowList entries={materials} key={({ item }) => item.id}>
								{#snippet row({ item, count })}<ItemRow {item} detail={item.source ?? undefined}><span>{count.toLocaleString('en')} needed</span></ItemRow>{/snippet}
							</RowList>
						</div>
					{/if}
				</section>
				{#if before.length > 0}
					<section class="panel panel--padded building__total">
						<h2>From the start</h2>
						<p class="soft small">With {before.map(({ name }) => name).join(' and ')}, all together:</p>
						<Materials price={total.price} materials={total.materials} />
					</section>
				{/if}
			</div>

			<div class="stack building__rest">
				{#if before.length > 0}
					<Fold id="building-before" title="You need this first"><RowList entries={before.slice(-1)} key={keyOf}>{#snippet row(shown)}<BuildingRow building={shown} />{/snippet}</RowList></Fold>
				{/if}
				{#if next.length > 0}
					<Fold id="building-next" title="The next step"><RowList entries={next} key={keyOf}>{#snippet row(shown)}<BuildingRow building={shown} />{/snippet}</RowList></Fold>
				{/if}
				{#if living.length > 0}
					<Fold id="building-animals" title="Who can live in it" count={living.length}><RowList entries={living} key={(animal) => animal.id}>{#snippet row(animal)}<AnimalRow {animal} />{/snippet}</RowList></Fold>
				{/if}
			</div>
		</div>

		<p><a class="button button--plain" href={wikiUrl(building.page ?? building.name)} target="_blank" rel="noreferrer">Open on the wiki <span aria-hidden="true">↗</span></a></p>
	</div>
{/if}

<style>
	.building__slot {
		flex: none;
		display: grid;
		place-items: center;
		width: 5rem;
		height: 5rem;
	}

	.building__cost {
		display: grid;
		gap: 0.3rem;
		padding: 0.9rem 1rem 0.8rem;
	}

	.building__gold {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 1.25rem;
	}

	/* The section is the panel, so the list in it needs no frame. */
	.building__things :global(.row-list) {
		margin: 0;
		border-top: 2px solid var(--line);
		box-shadow: none;
	}

	.building__total {
		display: grid;
		gap: 0.5rem;
	}

	.building__rest:not(:has(> *)) {
		display: none;
	}
</style>
