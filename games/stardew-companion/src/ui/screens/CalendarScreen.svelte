<script lang="ts">
	import { birthdaysIn, festivalsIn } from '../../core/data.ts';
	import { leavingAfter, wantedIn } from '../../core/seasons.ts';
	import { hasWords } from '../../core/words.ts';
	import { store } from '../../state/save.svelte.ts';
	import { wordsOn } from '../../state/view.svelte.ts';
	import Fold from '../parts/Fold.svelte';
	import LookEverywhere from '../parts/LookEverywhere.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import RowList from '../parts/RowList.svelte';
	import VillagerRow from '../parts/VillagerRow.svelte';
	import BundleSection from '../season/BundleSection.svelte';
	import FestivalList from '../season/FestivalList.svelte';
	import FestivalSection from '../season/FestivalSection.svelte';
	import LastChance from '../season/LastChance.svelte';

	const season = $derived(store.season);
	const words = $derived(wordsOn('calendar'));
	const isFound = ({ item }: { item: { name: string } }) => hasWords(words, item.name);

	const festivals = $derived(festivalsIn(season).filter(({ name }) => hasWords(words, name)));
	const birthdays = $derived(birthdaysIn(season).filter(({ villager }) => hasWords(words, villager.name)));
	const leaving = $derived(leavingAfter(store.farm, season).filter(isFound));
	const wanted = $derived(store.farm?.route === 'community' ? wantedIn(store.farm, season).filter(isFound) : []);
</script>

<div class="stack">
	{#if words}
		<PageHead title="Season calendar" />
		{#if festivals.length > 0}<Fold id="festivals" title="Festivals" count={festivals.length} isFound><FestivalList {festivals} /></Fold>{/if}
		{#if birthdays.length > 0}
			<Fold id="birthdays" title="Birthdays" count={birthdays.length} isFound>
				<RowList entries={birthdays} key={({ villager }) => villager.id} isWide>{#snippet row({ villager, day })}<VillagerRow {villager} {day} {words} />{/snippet}</RowList>
			</Fold>
		{/if}
		{#if leaving.length > 0}<LastChance {leaving} isFound />{/if}
		{#if wanted.length > 0}<Fold id="season-bundles" title="What my bundles need in {season}" count={wanted.length} isFound><BundleSection {wanted} /></Fold>{/if}
		<LookEverywhere {words} isEmpty={festivals.length + birthdays.length + leaving.length + wanted.length === 0} />
	{:else}
		<PageHead title="Season calendar"><p class="soft">Festivals and birthdays in {season}. Tap a day to open it.</p></PageHead>
		<FestivalSection {festivals} {leaving} />
		{#if store.farm?.route === 'community'}
			<Fold id="season-bundles" title="What my bundles need in {season}" isOpen={false}><BundleSection {wanted} /></Fold>
		{/if}
	{/if}
</div>
