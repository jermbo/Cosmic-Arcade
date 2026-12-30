<script lang="ts">
	import { seedInPlan, withSeeds } from '../../core/plan.ts';
	import { hasSeasons, plantsIn } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { router } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view } from '../../state/view.svelte.ts';
	import { chanceText, growthText, harvestText, regrowText } from '../growth-text.ts';
	import SeasonTags from '../parts/SeasonTags.svelte';
	import { limitText, saleText, whyNotText } from '../season/plan-text.ts';
	import PathPanel from './PathPanel.svelte';
	import type { Step } from './PathPanel.svelte';
	import SourceText from './SourceText.svelte';

	/** The way from the seed to the harvest, and into the planting plan. */
	let { crop, seed }: { crop: Item; seed: Item } = $props();

	const plan = $derived(store.plan);
	const place = $derived(seedInPlan(plan, seed, store.season));
	const plant = $derived(place && plantsIn(place.season).crops.find(({ item }) => item === seed));
	const steps: Step[] = $derived([
		{ item: seed, name: seed.name, lines: [seed.sale ? saleText(seed.sale) : 'No fixed price'] },
		{ icon: 'sprout', name: seed.growth ? growthText(seed.growth) : 'Varies', lines: [place && plant ? limitText(plant, place.season) : undefined] },
		{ item: crop, name: harvestText(crop.harvest!), lines: [chanceText(crop.harvest!), regrowText(crop)] },
	]);
	/** Some crops grow wild too. The others only say "Grow from" and the seed. */
	const alsoFrom = $derived(crop !== seed && !crop.source?.startsWith('Grow from') ? crop.source : null);

	function openPlan() {
		if (!place) return;
		store.setSeason(place.season);
		if (!place.why && place.count === 0) store.setPlan(withSeeds(plan, place.season, seed.id, 1));
		view.seasonTab = 'plan';
		router.go('calendar');
	}
</script>

<PathPanel title="From seed to harvest" {steps}>
	{#if seed.source}<p class="small"><strong>Get the seed:</strong> <span class="soft"><SourceText source={seed.source} /></span></p>{/if}
	{#if alsoFrom}<p class="small"><strong>Get the crop:</strong> <span class="soft"><SourceText source={alsoFrom} /></span></p>{/if}
	{#if crop.seasons && !hasSeasons(crop)}<SeasonTags seasons={crop.seasons} />{/if}
	{#if place}
		<div class="path__plan">
			{#if place.why}<span class="tag tag--need">{whyNotText(place.why)}{place.why === 'too-late' ? ` on ${place.season} ${plan.day}` : ''}</span>{/if}
			<button class={['button', place.why || place.count > 0 ? 'button--plain' : 'button--main']} type="button" onclick={openPlan}>
				{place.why ? 'Open my plan' : place.count > 0 ? `${place.count} in my plan` : 'Add to my plan'}
			</button>
		</div>
	{/if}
</PathPanel>

<style>
	.path__plan {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}
</style>
