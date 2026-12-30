<script lang="ts">
	import { seedInPlan, withSeeds } from '../../core/plan.ts';
	import { hasSeasons, plantsIn } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { router } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view } from '../../state/view.svelte.ts';
	import { chanceText, growthText, harvestText, regrowText } from '../growth-text.ts';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import SeasonTags from '../parts/SeasonTags.svelte';
	import { limitText, saleText, whyNotText } from '../season/plan-text.ts';

	/** The way from the seed to the harvest, and into the planting plan. */
	let { crop, seed }: { crop: Item; seed: Item } = $props();

	const plan = $derived(store.plan);
	const place = $derived(seedInPlan(plan, seed, store.season));
	const plant = $derived(place && plantsIn(place.season).crops.find(({ item }) => item === seed));
	const chance = $derived(crop.harvest && chanceText(crop.harvest));
	const again = $derived(regrowText(crop));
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

<section class="panel panel--padded path">
	<h2>From seed to harvest</h2>
	<ol class="path__steps">
		<li class="path__step">
			<ItemPicture item={seed} />
			<strong>{seed.name}</strong>
			<span class="soft small">{seed.sale ? saleText(seed.sale) : 'No fixed price'}</span>
		</li>
		<li class="path__step">
			<PixelIcon name="sprout" size={32} />
			<strong>{seed.growth ? growthText(seed.growth) : 'Varies'}</strong>
			{#if place && plant}<span class="soft small">{limitText(plant, place.season)}</span>{/if}
		</li>
		<li class="path__step">
			<ItemPicture item={crop} />
			<strong>{harvestText(crop.harvest!)}</strong>
			{#if chance}<span class="soft small">{chance}</span>{/if}
			{#if again}<span class="soft small">{again}</span>{/if}
		</li>
	</ol>
	{#if seed.source}<p class="small"><strong>Get the seed:</strong> <span class="soft">{seed.source}</span></p>{/if}
	{#if alsoFrom}<p class="small"><strong>Get the crop:</strong> <span class="soft">{alsoFrom}</span></p>{/if}
	{#if crop.seasons && !hasSeasons(crop)}<SeasonTags seasons={crop.seasons} />{/if}
	{#if place}
		<div class="path__plan">
			{#if place.why}<span class="tag tag--need">{whyNotText(place.why)}{place.why === 'too-late' ? ` on ${place.season} ${plan.day}` : ''}</span>{/if}
			<button class={['button', place.why || place.count > 0 ? 'button--plain' : 'button--main']} type="button" onclick={openPlan}>
				{place.why ? 'Open my plan' : place.count > 0 ? `${place.count} in my plan` : 'Add to my plan'}
			</button>
		</div>
	{/if}
</section>

<style>
	.path {
		display: grid;
		gap: 0.7rem;
	}

	.path__steps {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1.1rem;
	}

	.path__step {
		position: relative;
		display: grid;
		align-content: start;
		justify-items: center;
		gap: 0.15rem;
		line-height: 1.3;
		text-align: center;
		overflow-wrap: anywhere;
	}

	/* An arrow to the next step. */
	.path__step:not(:last-child)::after {
		content: '';
		position: absolute;
		top: 0.55rem;
		inset-inline-end: -0.95rem;
		width: 0.8rem;
		height: 0.9rem;
		background: var(--ink-soft);
		clip-path: polygon(0 35%, 50% 35%, 50% 0, 100% 50%, 50% 100%, 50% 65%, 0 65%);
	}

	.path__plan {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}
</style>
