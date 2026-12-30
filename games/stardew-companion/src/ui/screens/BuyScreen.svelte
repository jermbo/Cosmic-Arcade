<script lang="ts">
	import { whatToBuy } from '../../core/buy.ts';
	import type { Goal } from '../../core/buy.ts';
	import { MAX_GOLD, MAX_SEEDS, withSeeds, withSpeedGro } from '../../core/plan.ts';
	import type { Plan } from '../../core/plan.ts';
	import { move } from '../../motion/transitions.ts';
	import { cue } from '../../sound/cues.ts';
	import { hasWords } from '../../core/words.ts';
	import { router } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view, wordsOn } from '../../state/view.svelte.ts';
	import AdviceRow from '../buy/AdviceRow.svelte';
	import { adviceName, noAdviceText } from '../buy/buy-text.ts';
	import LookEverywhere from '../parts/LookEverywhere.svelte';
	import NumberField from '../parts/NumberField.svelte';
	import RowList from '../parts/RowList.svelte';
	import Segments from '../parts/Segments.svelte';
	import DayPicker from '../season/DayPicker.svelte';
	import GameFacts from '../season/GameFacts.svelte';
	import { goldText } from '../season/plan-text.ts';

	const GOALS: { value: Goal; label: string }[] = [
		{ value: 'most', label: 'Most gold' },
		{ value: 'fast', label: 'Gold back fast' },
	];
	const id = $props.id();
	const season = $derived(store.season);
	const plan = $derived(store.plan);
	const { advice, cheapest } = $derived(whatToBuy(plan, season, view.buyGoal));
	const best = $derived(advice.at(0));
	const words = $derived(wordsOn('buy'));
	const found = $derived(advice.filter(({ offer }) => hasWords(words, offer.item.name, offer.crop.name)));
	/** Every season starts on a Monday. */
	const isWednesday = $derived(plan.day % 7 === 3);

	const set = (change: Partial<Plan>) => store.setPlan({ ...plan, ...change });

	function pickGoal(goal: Goal) {
		cue.toggle(true);
		move('glide', () => (view.buyGoal = goal));
	}

	/** An empty plan starts with the answer. A plan that you made stays as it is. */
	function openPlan() {
		const isEmpty = Object.keys(plan.seeds[season] ?? {}).length === 0;
		if (isEmpty && best) {
			const { offer: { item }, count, speed } = best;
			store.setPlan(withSpeedGro(withSeeds(plan, season, item.id, count), season, item.id, speed.speedGro?.id ?? null));
		}
		router.go('plan');
	}
</script>

{#if words}
	<div class="stack">
		<h1 class="visually-hidden">What should I buy?</h1>
		{#if found.length > 0}
			<p class="soft small">With {goldText(plan.gold)} on {season} {plan.day}.</p>
			<RowList entries={found} key={({ offer }) => offer.item.id} isWide>
				{#snippet row(other)}<AdviceRow advice={other} {season} />{/snippet}
			</RowList>
		{/if}
		<LookEverywhere {words} isEmpty={found.length === 0} />
	</div>
{:else}
	<div class="buy">
		<section class="question panel panel--padded" aria-labelledby="{id}-title">
			<h1 id="{id}-title">What should I buy?</h1>
			<div class="question__numbers">
				<label for="{id}-gold">I have</label>
				<NumberField id="{id}-gold" value={plan.gold} most={MAX_GOLD} onnumber={(gold) => set({ gold })} />
				<span>gold</span>
				<label for="{id}-room">Room for</label>
				<NumberField id="{id}-room" value={plan.room} most={MAX_SEEDS} onnumber={(room) => room > 0 && set({ room })} />
				<span>plants</span>
			</div>
			<DayPicker {season} day={plan.day} onday={(day) => set({ day })} />
			{#if isWednesday}<p class="soft small">It is a Wednesday. Pierre's shop is closed, unless your Community Center is done.</p>{/if}
			<Segments legend="What do you want?" options={GOALS} value={view.buyGoal} onpick={pickGoal} />
		</section>

		<section class="stack answer" aria-label="The answer">
			<p class="visually-hidden" role="status">{best ? `Buy ${adviceName(best)}. It earns ${goldText(best.earns)}.` : 'Nothing to buy.'}</p>
			{#if best}
				<div class="answer__best panel"><AdviceRow advice={best} {season} isBest /></div>
				{#if advice.length > 1}
					<div class="answer__others">
						<h2>Or one of these</h2>
						<RowList entries={advice.slice(1)} key={({ offer }) => offer.item.id}>
							{#snippet row(other)}<AdviceRow advice={other} {season} />{/snippet}
						</RowList>
					</div>
				{/if}
				<p class="soft small">What you earn is after the cost, for crops of normal quality{plan.skills.includes('tiller') ? ', with 10% more from Tiller' : ''}. It counts one time of planting.</p>
				<p><button class="button button--plain" type="button" onclick={openPlan}>Mix seeds and see each harvest day</button></p>
			{:else}
				<p class="panel panel--padded">{noAdviceText(cheapest, plan.gold, season, plan.day)}</p>
			{/if}
		</section>

		<div class="buy__facts"><GameFacts /></div>
	</div>
{/if}

<style>
	.buy {
		display: grid;
		gap: var(--gap);
		align-items: start;
	}

	.question {
		display: grid;
		gap: 0.75rem;
	}

	.question__numbers {
		display: grid;
		grid-template-columns: auto minmax(0, 9rem) auto;
		align-items: center;
		justify-content: start;
		gap: 0.4rem 0.6rem;
		font-weight: 600;
	}

	.answer {
		gap: 0.9rem;
	}

	/* The answer stands out from the list below it. */
	.answer__best {
		--panel: color-mix(in srgb, var(--gold) 30%, light-dark(#fdf1d3, #38281f));
	}

	.answer__others {
		display: grid;
		gap: 0.5rem;
	}

	@container page (width > 44rem) {
		.buy {
			grid-template: auto 1fr / minmax(0, 1fr) minmax(0, 1fr);
		}

		.answer {
			grid-area: 1 / 2 / span 2;
		}
	}
</style>
