<script lang="ts">
	import { getItems } from '../../core/data.ts';
	import { farmBundles, bundleProgress } from '../../core/farm.ts';
	import { search, simplify } from '../../core/search.ts';
	import type { Result } from '../../core/search.ts';
	import { cue } from '../../sound/cues.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view } from '../../state/view.svelte.ts';
	import AnimalRow from '../parts/AnimalRow.svelte';
	import Fold from '../parts/Fold.svelte';
	import ItemAnswer from '../parts/ItemAnswer.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import RowList from '../parts/RowList.svelte';
	import Scene from '../parts/Scene.svelte';
	import VillagerRow from '../parts/VillagerRow.svelte';
	import { bundleTitle } from '../task-text.ts';

	function targetOf(result: Result): { id: string; name: string } {
		if (result.type === 'item') return result.item;
		if (result.type === 'animal') return result.animal;
		return result.type === 'villager' ? result.villager : result.bundle;
	}

	const results = $derived(search(view.shownQuery, store.farm));
	/** The word is the whole name of the first result. */
	const isFound = $derived.by(() => {
		const [first] = results;
		if (!first) return false;
		return simplify(targetOf(first).name) === simplify(view.shownQuery);
	});
	let wasFound = true;
	$effect(() => {
		if (isFound && !wasFound) cue.found();
		wasFound = isFound;
	});
	const recent = $derived(getItems(view.recent));
	/** Bundles that are started and not done: the ones to finish next. */
	const almost = $derived.by(() => {
		const farm = store.farm;
		if (!farm || farm.route === 'joja') return [];
		return farmBundles(farm)
			.map((bundle) => ({ bundle, progress: bundleProgress(farm, bundle) }))
			.filter(({ progress }) => progress.done > 0 && !progress.isComplete)
			.sort((a, b) => a.progress.needed - a.progress.done - (b.progress.needed - b.progress.done))
			.slice(0, 4);
	});

	const keyOf = (result: Result) => `${result.type} ${targetOf(result).id}`;
</script>

{#if view.shownQuery.trim()}
	<h1 class="visually-hidden">Search</h1>
	<p class="visually-hidden" role="status">{results.length} results</p>
	{#if results.length > 0}
		<RowList entries={results} key={keyOf}>
			{#snippet row(result)}
				{#if result.type === 'item'}
					<ItemRow item={result.item} words={view.shownQuery}><ItemAnswer item={result.item} /></ItemRow>
				{:else if result.type === 'animal'}
					<AnimalRow animal={result.animal} words={view.shownQuery} />
				{:else if result.type === 'villager'}
					<VillagerRow villager={result.villager} words={view.shownQuery} />
				{:else}
					<a class="bundle-link" href={link('bundles', result.bundle.id)}>
						<PixelIcon name="bundle" size={28} />
						<strong>{bundleTitle(result.bundle)}</strong>
					</a>
				{/if}
			{/snippet}
		</RowList>
	{:else}
		<div class="panel panel--padded">
			<h2>Nothing found for “{view.shownQuery.trim()}”</h2>
			<p class="soft">Try fewer letters.</p>
		</div>
	{/if}
{:else}
	<div class="stack">
		<header class="hero panel">
			<div class="hero__scene"><Scene /></div>
			<div class="hero__sign">
				<h1>Stardew Companion</h1>
				<p>Who loves it, which bundle needs it, where to get it.</p>
			</div>
		</header>

		{#if !store.farm}
			<section class="panel panel--padded welcome">
				<p>Search works right away. Add your farm to check off bundles too.</p>
				<a class="button button--main" href={link('farm-new')}>Add your farm</a>
			</section>
		{/if}

		<div class="grid">
			{#if almost.length > 0}
				<Fold id="almost-done" title="Almost done" count={almost.length}>
					<RowList entries={almost} key={({ bundle }) => bundle.id}>
						{#snippet row({ bundle, progress })}
							<a class="bundle-link" href={link('bundles', bundle.id)}>
								<PixelIcon name="bundle" size={28} />
								<strong>{bundle.name}</strong>
								<span class="tag bundle-link__left">{progress.needed - progress.done} to go</span>
							</a>
						{/snippet}
					</RowList>
				</Fold>
			{/if}
			{#if recent.length > 0}
				<Fold id="recent" title="Looked up before">
					<RowList entries={recent} key={(item) => item.id}>
						{#snippet row(item)}<ItemRow {item}><ItemAnswer {item} /></ItemRow>{/snippet}
					</RowList>
				</Fold>
			{/if}
		</div>
	</div>
{/if}

<style>
	.hero__scene {
		height: clamp(8.5rem, 34cqi, 15rem);
	}

	.hero__sign {
		padding: 0.8rem 1rem 1rem;
		border-top: var(--pixel) solid var(--stroke);
	}

	.welcome {
		display: grid;
		gap: 0.75rem;
		justify-items: start;
	}

	.bundle-link {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.5rem;
		padding: 0.5rem 0.75rem 0.5rem 1.1rem;
		color: inherit;
		text-decoration: none;
	}

	.bundle-link__left {
		margin-inline-start: auto;
	}
</style>
