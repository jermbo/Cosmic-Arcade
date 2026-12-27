<script lang="ts">
	import { onMount } from 'svelte';
	import { bundleData } from '../../core/data.ts';
	import { bundleProgress, farmBundles, farmProgress, unpickedCount } from '../../core/farm.ts';
	import type { TaskFilter } from '../../core/farm.ts';
	import { SEASONS } from '../../core/types.ts';
	import type { Bundle } from '../../core/types.ts';
	import { move } from '../../motion/transitions.ts';
	import { cue } from '../../sound/cues.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view } from '../../state/view.svelte.ts';
	import BundleCard from '../parts/BundleCard.svelte';
	import Count from '../parts/Count.svelte';
	import FarmForm from '../parts/FarmForm.svelte';
	import Fold from '../parts/Fold.svelte';
	import JojaList from '../parts/JojaList.svelte';
	import Meter from '../parts/Meter.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import { hasTasksFor } from '../bundle-filter.ts';

	/** The bundle to open first, when a link points at one. */
	let { openId }: { openId: string | null } = $props();

	const farm = $derived(store.farm);
	const progress = $derived(farm && farmProgress(farm));
	const filter = $derived({ stillNeeded: view.stillNeeded, season: view.bundleSeason });
	const isFiltered = $derived(filter.stillNeeded || filter.season !== null);
	const rooms = $derived.by(() => {
		if (!farm) return [];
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

{#if !farm || !progress}
	<div class="stack">
		<h1>Add your farm</h1>
		<p>Then you can check off bundles here. You can add more farms later.</p>
		<FarmForm />
	</div>
{:else if farm.route === 'joja'}
	<JojaList {farm} />
{:else}
	<div class="stack">
		<header class="bundles__head">
			<h1>Bundles</h1>
			<p class="bundles__count"><strong><Count value={progress.done} /></strong> of {progress.needed} done</p>
			<div class="bundles__meter"><Meter done={progress.done} needed={progress.needed} label="Bundles done" /></div>
		</header>

		<div class="bundles__filters" data-sound="none" role="group" aria-label="Filter">
			<button class="chip" type="button" aria-pressed={view.stillNeeded} onclick={() => pick({ stillNeeded: !view.stillNeeded, season: view.bundleSeason })}>Still needed</button>
			{#each SEASONS as season (season)}
				<button class="chip bundles__season" type="button" aria-pressed={view.bundleSeason === season} onclick={() => pick({ stillNeeded: view.stillNeeded, season: view.bundleSeason === season ? null : season })}>
					<PixelIcon name={season} size={20} />{season}
				</button>
			{/each}
		</div>

		{#if farm.bundleSet === 'remixed'}
			{const open = $derived(unpickedCount(farm))}
			<div class="panel panel--padded bundles__remix">
				<p>{open > 0 ? `${open} bundles are not picked yet.` : 'All your bundles are picked.'}</p>
				<a class={['button', open > 0 && 'button--main', open === 0 && 'button--plain']} href={link('farm-setup', farm.id)}>{open > 0 ? 'Pick my bundles' : 'Change my bundles'}</a>
			</div>
		{/if}

		{#if isEmpty}<p class="panel panel--padded">Nothing left with this filter.</p>{/if}

		{#each rooms as { room, total, done, unpicked, shown } (room.id)}
			{#if shown.length > 0 || (!isFiltered && unpicked > 0)}
				<Fold id="room-{room.id}" title={room.name} isOnGround>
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
			<Fold id="room-after" title="After the Community Center" isOnGround>
				{#snippet extra()}<span class="soft small bundles__reward">In the abandoned JojaMart. Not one of the 30.</span>{/snippet}
				<div class="grid"><BundleCard {farm} bundle={missing} {filter} /></div>
			</Fold>
		{/if}
	</div>
{/if}

<style>
	.bundles__head {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: baseline;
		gap: 0.4rem 1rem;
	}

	.bundles__meter {
		grid-column: 1 / -1;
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
