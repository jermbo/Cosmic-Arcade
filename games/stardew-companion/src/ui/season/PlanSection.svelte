<script lang="ts">
	import { outcomeOf, shopFor, withoutSeeds, withSeeds, withSpeedGro } from '../../core/plan.ts';
	import type { NotToday, Offer } from '../../core/plan.ts';
	import type { Item } from '../../core/types.ts';
	import { hasWords } from '../../core/words.ts';
	import { store } from '../../state/save.svelte.ts';
	import { wordsOn } from '../../state/view.svelte.ts';
	import { growthText } from '../growth-text.ts';
	import Fold from '../parts/Fold.svelte';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import ItemRow from '../parts/ItemRow.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import LookEverywhere from '../parts/LookEverywhere.svelte';
	import RowList from '../parts/RowList.svelte';
	import HarvestMonth from './HarvestMonth.svelte';
	import { goldText, limitText, whyNotText } from './plan-text.ts';
	import PlanSetup from './PlanSetup.svelte';
	import SeedRow from './SeedRow.svelte';
	import { needsText, resultText } from './speed-text.ts';

	const season = $derived(store.season);
	const plan = $derived(store.plan);
	const { offers, notToday } = $derived(shopFor(plan, season));
	/** The search only makes the lists shorter. The seeds that you picked still count. */
	const words = $derived(wordsOn('plan'));
	const seeds = $derived(offers.filter(({ item, crop }) => hasWords(words, item.name, crop.name)));
	const closed = $derived(notToday.filter(({ plant }) => hasWords(words, plant.item.name)));
	const outcome = $derived(outcomeOf(offers, plan));
	const { cost, left, sales, end, later, harvests, speedNeeds } = $derived(outcome);
	const hasSpeed = $derived(speedNeeds.length > 0);

	let days = $state<HTMLElement | null>(null);

	const setCount = (offer: Offer, count: number) => store.setPlan(withSeeds(plan, season, offer.item.id, count));
	const growthOf = ({ growth }: Item) => (growth?.days ? `${growthText(growth)} to grow` : 'Growing time varies');
</script>

<div class="plan">
	<div class="plan__choose stack">
		{#if !words}<PlanSetup />{/if}
		{#if seeds.length > 0}
			<Fold id="plan-seeds" title="Pick your seeds" count={seeds.length} isFound={words !== ''}>
				<p class="fold__note soft">What you can buy on this day. The best earner per day is at the top.</p>
				<RowList entries={seeds} key={(offer) => offer.item.id}>
					{#snippet row(offer)}<SeedRow {offer} {season} {left} oncount={(count) => setCount(offer, count)} onspeed={(speedGro) => store.setPlan(withSpeedGro(plan, season, offer.item.id, speedGro))} />{/snippet}
				</RowList>
			</Fold>
		{:else if !words}
			<p class="panel panel--padded">No seed that you can buy on {season} {plan.day} has time to grow.</p>
		{/if}
	</div>

	{#if offers.length > 0}
		<div class="plan__result">
			<!-- It stays in sight while you pick. -->
			<div class="plan__money panel">
				<div aria-live="polite" aria-atomic="true">
					{#if cost === 0}
						<p class="plan__end">Add seeds to see what you earn</p>
					{:else if left < 0}
						<p class="plan__end plan__end--short">You need {goldText(-left)} more</p>
						<p class="soft small">{hasSpeed ? 'These seeds and their Speed-Gro' : 'These seeds'} cost {goldText(cost)}.</p>
					{:else}
						<p class="plan__end">You end {season} with about {goldText(end)}</p>
						<p class="soft small">{goldText(left)} left to spend</p>
					{/if}
				</div>
				{#if cost > 0}<button class="button button--plain plan__jump" type="button" aria-label="Go to your harvest days" onclick={() => days?.scrollIntoView({ block: 'center' })}><PixelIcon name="calendar" size={24} /><span aria-hidden="true">↓</span></button>{/if}
			</div>
			{#if cost > 0}
				<div class="stack" bind:this={days}>
					<HarvestMonth {season} plantDay={plan.day} {harvests} />
					<div class="plan__sum">
						{#if hasSpeed}<p class="plan__speed"><ItemPicture item={speedNeeds[0].speedGro} size="1.25rem" /><span>{needsText(speedNeeds)} <strong>{resultText(outcome)}</strong></span></p>{/if}
						<p>{hasSpeed ? 'Seeds and Speed-Gro' : 'Seeds'} cost {goldText(cost)}. {harvests.length > 0 ? `Harvests in ${season} sell for about ${goldText(sales)}.` : `Nothing is ready in ${season}.`}{#if later > 0}{' '}After {season}, they earn about {goldText(later)} more.{/if}</p>
						<p class="soft small">For crops of normal quality{plan.skills.includes('tiller') ? ', with 10% more from Tiller' : ''}. Fertilizer for better quality is not counted.</p>
						<button class="button button--plain" type="button" onclick={() => store.setPlan(withoutSeeds(plan, season))}>Clear my seeds</button>
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>

{#if closed.length > 0}
	<Fold id="plan-not-today" title="Not on sale on this day" count={closed.length} isOpen={false} isFound={words !== ''}>
		<RowList entries={closed} key={({ plant }) => plant.item.id} isWide>
			{#snippet row({ plant, why }: NotToday)}
				<ItemRow item={plant.item} {words} detail={plant.item.source ?? undefined}>
					<span class="wrap tags">
						<span class="tag tag--need">{whyNotText(why)}</span>
						{#if why !== 'too-late'}<span class="tag">{limitText(plant, season)}</span>{/if}
						<span class="tag">{growthOf(plant.item)}</span>
					</span>
				</ItemRow>
			{/snippet}
		</RowList>
	</Fold>
{/if}
<LookEverywhere {words} isEmpty={seeds.length + closed.length === 0} />

<style>
	.plan {
		display: flex;
		flex-direction: column;
		gap: var(--gap);
	}

	/* Its parts are parts of the plan, so the money can stay in sight over the seeds. */
	.plan__result {
		display: contents;
	}

	.plan__money {
		position: sticky;
		z-index: 2;
		bottom: var(--pixel);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.5rem 1rem 0.6rem;
	}

	.plan__jump {
		flex: none;
		gap: 0.25rem;
		padding-inline: 0.6rem;
	}

	.plan__end {
		font-size: 1.125rem;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
	}

	.plan__end--short {
		color: var(--heart);
	}

	.plan__sum {
		display: grid;
		justify-items: start;
		gap: 0.5rem;
	}

	/* The same picture marks the days in the calendar. */
	.plan__speed {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.5rem;
	}

	/* Side by side: the seeds, and what they bring in. */
	@container page (width > 44rem) {
		.plan {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			align-items: start;
		}

		.plan__result {
			position: sticky;
			top: 0.9rem;
			display: grid;
			gap: var(--gap);
		}

		.plan__money {
			position: static;
		}

		/* The days are right below it. */
		.plan__jump {
			display: none;
		}
	}
</style>
