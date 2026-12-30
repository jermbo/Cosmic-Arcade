<script lang="ts">
	import { onMount } from 'svelte';
	import { bundleData } from '../../core/data.ts';
	import { bundleProgress, farmBundles, farmProgress, newFarm, unpickedCount } from '../../core/farm.ts';
	import type { TaskFilter } from '../../core/farm.ts';
	import { SEASONS } from '../../core/types.ts';
	import type { Bundle } from '../../core/types.ts';
	import { move } from '../../motion/transitions.ts';
	import { cue } from '../../sound/cues.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view, wordsOn } from '../../state/view.svelte.ts';
	import BundleCard from '../parts/BundleCard.svelte';
	import Count from '../parts/Count.svelte';
	import Fold from '../parts/Fold.svelte';
	import JojaList from '../parts/JojaList.svelte';
	import LookEverywhere from '../parts/LookEverywhere.svelte';
	import Meter from '../parts/Meter.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import { hasTasksFor } from '../bundle-filter.ts';

	/** The bundle to open first, when a link points at one. */
	let { openId }: { openId: string | null } = $props();

	/** Shows the standard bundles when you have no farm. The first check keeps it, so you never have to fill in a form. */
	const example = newFarm('My farm', 'community', 'standard');
	const farm = $derived(store.farm ?? example);
	const progress = $derived(farmProgress(farm));
	const words = $derived(wordsOn('bundles'));
	const filter = $derived({ stillNeeded: view.stillNeeded, season: view.bundleSeason, words });
	const isFiltered = $derived(filter.stillNeeded || filter.season !== null || words !== '');
	const rooms = $derived.by(() => {
		const bundles = farmBundles(farm);
		return bundleData.rooms.map((room) => {
			const all = bundles.filter((bundle) => bundle.room === room.id);
			return {
				room,
				all,
				total: all.length + unpickedCount(farm, room.id),
				done: all.filter((bundle) => bundleProgress(farm, bundle).isComplete).length,
				unpicked: unpickedCount(farm, room.id),
				shown: all.filter((bundle) => hasTasksFor(farm, bundle, filter)),
			};
		});
	});
	function pick({ stillNeeded, season }: TaskFilter) {
		cue.toggle(stillNeeded || season !== null);
		move('glide', () => {
			view.stillNeeded = stillNeeded;
			view.bundleSeason = season;
		});
	}

	const isEmpty = $derived(rooms.every(({ shown }) => shown.length === 0));

	onMount(() => {
		if (!openId) return;
		view.folds[`bundle-${openId}`] = true;
		const room = rooms.find(({ all }) => all.some((bundle) => bundle.id === openId))?.room.id ?? 'after';
		view.folds[`room-${room}`] = true;
		view.stillNeeded = false;
		view.bundleSeason = null;
		requestAnimationFrame(() => document.getElementById(`bundle-${openId}`)?.scrollIntoView({ block: 'start' }));
	});

	const missing: Bundle = bundleData.missing;
</script>

{#if farm.route === 'joja'}
	<JojaList {farm} />
{:else}
	<div class="stack">
		<PageHead title="Bundles" />
		{#if words}
			<!-- The answer comes first. -->
		{:else if store.farm}
			<div class="bundles__done">
				<p><strong><Count value={progress.done} /></strong> of {progress.needed} done</p>
				<Meter done={progress.done} needed={progress.needed} label="Bundles done" />
			</div>
		{:else}
			<p class="soft">What the Community Center asks for. You can check things off, but you do not have to. <a href={link('farm-new')}>I have remixed bundles, or Joja</a></p>
		{/if}

		<div class="bundles__filters" data-sound="none" role="group" aria-label="Filter">
			<button class="chip" type="button" aria-pressed={view.stillNeeded} onclick={() => pick({ stillNeeded: !view.stillNeeded, season: view.bundleSeason })}>Still needed</button>
			{#each SEASONS as season (season)}
				<button class="chip bundles__season" type="button" aria-pressed={view.bundleSeason === season} onclick={() => pick({ stillNeeded: view.stillNeeded, season: view.bundleSeason === season ? null : season })}>
					<PixelIcon name={season} size={20} />{season}
				</button>
			{/each}
		</div>

		{#if farm.bundleSet === 'remixed' && !words}
			{const open = $derived(unpickedCount(farm))}
			<div class="panel panel--padded bundles__remix">
				<p>{open > 0 ? `${open} bundles are not picked yet.` : 'All your bundles are picked.'}</p>
				<a class={['button', open > 0 && 'button--main', open === 0 && 'button--plain']} href={link('farm-setup', farm.id)}>{open > 0 ? 'Pick my bundles' : 'Change my bundles'}</a>
			</div>
		{/if}

		{#if isEmpty && !words}<p class="panel panel--padded">Nothing left with this filter.</p>{/if}

		{#each rooms as { room, total, done, unpicked, shown } (room.id)}
			{#if shown.length > 0 || (!isFiltered && unpicked > 0)}
				<Fold id="room-{room.id}" title={room.name} isOnGround isFound={words !== ''}>
					{#snippet extra()}
						<span class={['tag', done === total && 'tag--done']}><span><Count value={done} />/{total}</span></span>
						<span class="soft small bundles__reward">Reward: {room.reward}</span>
					{/snippet}
					<div class="grid">
						{#each shown as bundle (bundle.id)}<BundleCard {farm} {bundle} {filter} />{/each}
					</div>
				</Fold>
			{/if}
		{/each}

		{#if hasTasksFor(farm, missing, filter)}
			<Fold id="room-after" title="After the Community Center" isOnGround isFound={words !== ''}>
				{#snippet extra()}<span class="soft small bundles__reward">In the abandoned JojaMart. Not one of the 30.</span>{/snippet}
				<div class="grid"><BundleCard {farm} bundle={missing} {filter} /></div>
			</Fold>
		{/if}
		<LookEverywhere {words} isEmpty={isEmpty && !hasTasksFor(farm, missing, filter)} />
	</div>
{/if}

<style>
	.bundles__done {
		display: grid;
		gap: 0.4rem;
	}

	/* One row that scrolls sideways, so the filters never take half of the screen. */
	.bundles__filters {
		display: flex;
		gap: 0.6rem;
		margin-inline: -0.75rem;
		padding: 0.1rem 0.75rem;
		overflow-x: auto;
		scrollbar-width: none;
	}

	.bundles__filters .chip {
		flex: none;
	}

	.bundles__season {
		text-transform: capitalize;
	}

	.bundles__remix {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1rem;
	}

	.bundles__reward {
		flex-basis: 100%;
		/* In line with the title, after the arrow. */
		padding-inline-start: 1.6rem;
	}
</style>
