<script lang="ts">
	import { isOpen, needsFor } from '../../core/farm.ts';
	import { whatBites } from '../../core/fish.ts';
	import type { DayPart, Water } from '../../core/fish.ts';
	import type { Item } from '../../core/types.ts';
	import { hasWords } from '../../core/words.ts';
	import { move } from '../../motion/transitions.ts';
	import { cue } from '../../sound/cues.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view, wordsOn } from '../../state/view.svelte.ts';
	import BiteRow from '../fish/BiteRow.svelte';
	import Fold from '../parts/Fold.svelte';
	import LookEverywhere from '../parts/LookEverywhere.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import RowList from '../parts/RowList.svelte';
	import Segments from '../parts/Segments.svelte';

	const PARTS: { value: DayPart; label: string; note: string }[] = [
		{ value: 'morning', label: 'Morning', note: '6am – 12pm' },
		{ value: 'afternoon', label: 'Afternoon', note: '12pm – 6pm' },
		{ value: 'night', label: 'Night', note: '6pm – 2am' },
	];
	type Sky = 'dry' | 'rain';
	const SKIES = [
		{ value: 'dry' as Sky, label: 'Dry', icon: 'summer' as const },
		{ value: 'rain' as Sky, label: 'Rain', icon: 'rain' as const },
	];
	const TITLES: Record<Water, string> = { ocean: 'Ocean', river: 'River', lake: 'Mountain Lake', special: 'Special places', legend: 'Legendary fish' };
	const NOTES: Partial<Record<Water, string>> = { special: 'Far away, or in a place that you have to open first.', legend: 'Very hard to catch.' };

	const farm = $derived(store.farm);
	const hasBundles = $derived(farm?.route === 'community');
	const isWanted = (fish: Item) => !view.fishForBundles || !hasBundles || needsFor(farm!, fish.id).some(isOpen);
	const { now, later } = $derived(whatBites(store.season, { part: view.fishPart, isRaining: view.isRaining }, isWanted));
	/** One fish can be in two places. */
	const count = $derived(new Set(now.flatMap(({ fish }) => fish)).size);

	const words = $derived(wordsOn('fish'));
	/** A search finds every fish of the season. The row says at what time and in which weather it bites. */
	const found = $derived([...new Set([...now.flatMap(({ fish }) => fish), ...later])].filter((fish) => hasWords(words, fish.name, fish.catch?.place ?? '')));

	function change(next: () => void, isOn = true) {
		cue.toggle(isOn);
		move('glide', next);
	}
</script>

{#if words}
	<div class="stack">
		<h1 class="visually-hidden">What can I catch?</h1>
		{#if found.length > 0}
			<p class="soft small">At any time of the day, in {store.season}.</p>
			<RowList entries={found} key={(entry) => entry.id} isWide>{#snippet row(entry)}<BiteRow fish={entry} {words} />{/snippet}</RowList>
		{/if}
		<LookEverywhere {words} isEmpty={found.length === 0} />
	</div>
{:else}
	<div class="stack">
		<section class="moment panel panel--padded">
			<h1>What can I catch?</h1>
			<Segments legend="Time of the day" options={PARTS} value={view.fishPart} onpick={(part) => change(() => (view.fishPart = part))} />
			<Segments legend="Weather" options={SKIES} value={view.isRaining ? 'rain' : 'dry'} onpick={(sky) => change(() => (view.isRaining = sky === 'rain'))} />
			{#if hasBundles}
				<div><button class="chip" type="button" data-sound="none" aria-pressed={view.fishForBundles} onclick={() => change(() => (view.fishForBundles = !view.fishForBundles), !view.fishForBundles)}><PixelIcon name="bundle" size={20} />For my bundles</button></div>
			{/if}
		</section>

		<p class="visually-hidden" role="status">{count} fish</p>
		{#if now.length > 0}
			<div class="stack">
				{#each now as { water, fish } (water)}
					<Fold id="fish-{water}" title={TITLES[water]} count={fish.length} isOpen={!NOTES[water]}>
						{#if NOTES[water]}<p class="fold__note soft">{NOTES[water]}</p>{/if}
						<RowList entries={fish} key={(entry) => entry.id} isWide>{#snippet row(entry)}<BiteRow fish={entry} {water} />{/snippet}</RowList>
					</Fold>
				{/each}
			</div>
		{:else}
			<p class="panel panel--padded">No fish for your bundles bites now.</p>
		{/if}

		{#if later.length > 0}
			<Fold id="fish-later" title="Not now, but in {store.season}" count={later.length} isOpen={false}>
				<p class="fold__note soft">They bite at another time of the day, or in other weather.</p>
				<RowList entries={later} key={(entry) => entry.id} isWide>{#snippet row(entry)}<BiteRow fish={entry} />{/snippet}</RowList>
			</Fold>
		{/if}
	</div>
{/if}

<style>
	.moment {
		display: grid;
		gap: 0.6rem;
	}
</style>
