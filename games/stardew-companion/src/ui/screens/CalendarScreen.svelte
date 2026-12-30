<script lang="ts">
	import { store } from '../../state/save.svelte.ts';
	import Fold from '../parts/Fold.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import BundleSection from '../season/BundleSection.svelte';
	import FestivalSection from '../season/FestivalSection.svelte';

	const season = $derived(store.season);
</script>

<div class="stack">
	<PageHead title="Season calendar"><p class="soft">Festivals and birthdays in {season}. Tap a day to open it.</p></PageHead>
	<FestivalSection />
	{#if store.farm?.route === 'community'}
		<Fold id="season-bundles" title="What my bundles need in {season}" isOpen={false}><BundleSection farm={store.farm} /></Fold>
	{/if}
</div>
