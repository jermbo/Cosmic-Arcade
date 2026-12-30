<script lang="ts">
	import { getItems } from '../../core/data.ts';
	import { farmBundles, bundleProgress } from '../../core/farm.ts';
	import { search } from '../../core/search.ts';
	import type { Result } from '../../core/search.ts';
	import { simplify } from '../../core/words.ts';
	import type { IconName } from '../../art/icons.ts';
	import { cue } from '../../sound/cues.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view, wordsOn } from '../../state/view.svelte.ts';
	import AnimalRow from '../parts/AnimalRow.svelte';
	import BuildingRow from '../parts/BuildingRow.svelte';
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
		if (result.type === 'building') return result.building;
		return result.type === 'villager' ? result.villager : result.bundle;
	}

	const words = $derived(wordsOn('search'));
	const results = $derived(search(words, store.farm));
	/** The word is the whole name of the first result. */
	const isFound = $derived.by(() => {
		const [first] = results;
		if (!first) return false;
		return simplify(targetOf(first).name) === simplify(words);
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

	/** Every page that has no tab of its own. */
	const pages = $derived<{ screen: string; icon: IconName; name: string; note: string }[]>([
		{ screen: 'villagers', icon: 'heart', name: 'Villagers', note: 'What everybody loves and likes' },
		store.farm?.route === 'joja'
			? { screen: 'bundles', icon: 'bundle', name: 'Joja projects', note: 'What each project costs' }
			: { screen: 'bundles', icon: 'bundle', name: 'Bundles', note: 'What the Community Center asks for' },
		{ screen: 'calendar', icon: 'calendar', name: 'Season calendar', note: 'Festivals, birthdays and last chances' },
		{ screen: 'plan', icon: 'sprout', name: 'Planting plan', note: 'Mix seeds and see each harvest day' },
		{ screen: 'wild', icon: 'berries', name: 'Wild food and trees', note: 'What you can pick up outside' },
	]);

	const keyOf = (result: Result) => `${result.type} ${targetOf(result).id}`;
</script>

{#if words}
	<h1 class="visually-hidden">Search</h1>
	<p class="visually-hidden" role="status">{results.length} results</p>
	{#if results.length > 0}
		<RowList entries={results} key={keyOf}>
			{#snippet row(result)}
				{#if result.type === 'item'}
					<ItemRow item={result.item} {words}><ItemAnswer item={result.item} /></ItemRow>
				{:else if result.type === 'animal'}
					<AnimalRow animal={result.animal} {words} />
				{:else if result.type === 'building'}
					<BuildingRow building={result.building} {words} />
				{:else if result.type === 'villager'}
					<VillagerRow villager={result.villager} {words} />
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
			<h2>Nothing found for “{words}”</h2>
			<p class="soft">Try fewer letters.</p>
		</div>
	{/if}
{:else}
	<div class="stack">
		<header class="hero panel">
			<div class="hero__scene"><Scene /></div>
			<div class="hero__sign">
				<h1>Look up anything</h1>
				<p>Type a name. You see where to get it, who loves it and which bundle needs it.</p>
			</div>
		</header>

		<nav aria-label="More pages">
			<RowList entries={pages} key={({ screen }) => screen}>
				{#snippet row({ screen, icon, name, note })}
					<a class="page-link" href={link(screen)}>
						<PixelIcon name={icon} size={28} />
						<span><strong>{name}</strong><br /><span class="soft small">{note}</span></span>
						<span class="page-link__arrow" aria-hidden="true">→</span>
					</a>
				{/snippet}
			</RowList>
		</nav>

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

	.page-link,
	.bundle-link {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.5rem;
		padding: 0.5rem 0.75rem 0.5rem 1.1rem;
		color: inherit;
		text-decoration: none;
	}

	.page-link {
		line-height: 1.35;
	}

	.page-link__arrow,
	.bundle-link__left {
		margin-inline-start: auto;
	}
</style>
