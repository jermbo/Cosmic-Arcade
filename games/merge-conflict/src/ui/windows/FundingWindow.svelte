<script lang="ts">
	import { PRODUCTS, ROUNDS } from '#catalog';
	import { TEXT } from '#config/words/screens.ts';
	import { formatNumber, formatPercent } from '../../game/format.ts';
	import { canRaise, isIpoNext, nextRound, roundCash, roundGoals, type GoalProgress } from '../../game/funding.ts';
	import { bigTechList, companyValue, shareBonus, sharesForIpo } from '../../game/ipo.ts';
	import { session } from '../../state/session.svelte.ts';
	import Icon from '../art/Icon.svelte';
	import Window from './Window.svelte';

	let { onminimize }: { onminimize?: () => void } = $props();

	const game = $derived(session.game!);
	const now = $derived(session.rates!);
	const round = $derived(nextRound(game));
	const goals = $derived(roundGoals(game));
	const ready = $derived(canRaise(game));
	const value = $derived(companyValue(game));
	const ladder = $derived(bigTechList(game.company, value));
	const bonus = $derived(now.prestige - 1);

	function label({ goal, target }: GoalProgress): string {
		const shown = goal.kind === 'earned' ? `${TEXT.currency}${formatNumber(target)}` : String(target);
		const product = goal.kind === 'feature' ? PRODUCTS.find((p) => p.id === goal.product)!.name : '';
		return TEXT.funding.goal[goal.kind](shown, product);
	}
</script>

<Window title={TEXT.funding.heading} icon="funding" name="funding" {onminimize}>
	<div class="stack">
		{#if round}
			<article class={['card', 'round', ready && 'round--ready']} data-tutorial="goals">
				<h3 class="round__name">{TEXT.funding.next(round.name)}</h3>
				<p class="card__note">{round.pitch}</p>
				<h4 class="round__unlocks">{TEXT.funding.goals}</h4>
				<ul class="stack">
					{#each goals as progress (progress.goal)}
						<li class={['goal', progress.done && 'goal--done']}>
							<span class="goal__mark" aria-hidden="true">{#if progress.done}<Icon name="check" size={16} />{/if}</span>
							<span class="goal__label">{label(progress)}</span>
							<span class="goal__count number">{formatNumber(progress.current)}/{formatNumber(progress.target)}</span>
							<div class="goal__bar meter"><div class="meter__fill meter__fill--good" style:transform={`scaleX(${progress.part})`}></div></div>
						</li>
					{/each}
				</ul>
				{#if isIpoNext(game)}
					<p class="card__note">{TEXT.funding.ipoShares(sharesForIpo(game), formatPercent(shareBonus(sharesForIpo(game))))}</p>
					<button type="button" class="button button--primary button--wide" disabled={!ready} onclick={() => (session.dialog = 'goPublic')}>
						{TEXT.funding.goPublic}
					</button>
				{:else}
					<button type="button" class="button button--primary button--wide" disabled={!ready} onclick={() => session.raise()}>
						<span class="round__raise">
							{TEXT.funding.raise(round.name)}
							<small>{TEXT.funding.cash(`${TEXT.currency}${formatNumber(roundCash(game))}`)}</small>
						</span>
					</button>
				{/if}
				<h4 class="round__unlocks">{TEXT.funding.unlocks}</h4>
				<ul class="round__list">
					{#each round.unlocks as unlock (unlock)}
						<li>{unlock}</li>
					{/each}
				</ul>
			</article>
		{/if}

		<h3 class="section-title">{TEXT.funding.ladder}</h3>
		<ol class="ladder">
			{#each ROUNDS as step, index (step.name)}
				<li class={['ladder__step', index <= game.round && 'ladder__step--done', index === game.round + 1 && 'ladder__step--next']}>{step.name}</li>
			{/each}
		</ol>
		<p class="card__note">{bonus > 0 ? TEXT.funding.bonus(formatPercent(bonus)) : TEXT.funding.noBonus}</p>

		<h3 class="section-title">{TEXT.funding.giants}</h3>
		<p class="card__note">{TEXT.funding.value}: <strong class="number number--money">{TEXT.currency}{formatNumber(value)}</strong></p>
		<ol class="giants">
			{#each ladder as entry (entry.name)}
				<li class={['giants__row', entry.you && 'giants__row--you']}>
					<span class="number">#{entry.rank}</span>
					<span><strong>{entry.name}</strong> <span class="card__note">{entry.motto ?? TEXT.funding.you}</span></span>
					<span class="number">{TEXT.currency}{formatNumber(entry.value)}</span>
				</li>
			{/each}
		</ol>
	</div>
</Window>

<style>
	.round {
		border-color: var(--line);
	}

	.round--ready {
		animation: ready 1.4s ease-in-out infinite;
	}

	.round__name {
		font-family: var(--font-display);
		font-size: var(--text-title);
	}

	.round__raise {
		display: grid;
	}

	.round__raise small {
		font-family: var(--font-body);
		font-size: var(--text-small);
	}

	.round__unlocks {
		font-family: var(--font-display);
	}

	.round__list {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1);
	}

	.round__list li {
		padding: var(--space-1) var(--space-2);
		border: var(--line-w) solid var(--line-soft);
		border-radius: 99px;
		background: var(--win);
		font-size: var(--text-small);
	}

	.goal {
		display: grid;
		grid-template-columns: 22px 1fr auto;
		align-items: center;
		gap: var(--space-1) var(--space-2);
		font-size: var(--text-body);
	}

	.goal__mark {
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border: var(--line-w) solid var(--line);
		border-radius: var(--radius-small);
	}

	.goal--done .goal__mark {
		background: var(--accent);
		color: var(--on-accent);
	}

	.goal__count {
		font-size: var(--text-small);
		font-weight: 700;
	}

	.goal__bar {
		grid-column: 2 / -1;
	}

	.ladder {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1);
		margin: 0;
		padding: 0;
	}

	.ladder__step {
		flex: 1 1 auto;
		padding: var(--space-1) var(--space-2);
		border: var(--line-w) dashed var(--line-soft);
		border-radius: var(--radius-small);
		color: var(--muted);
		font-size: var(--text-small);
		text-align: center;
	}

	.ladder__step--done {
		border-style: solid;
		border-color: var(--line);
		background: var(--accent);
		color: var(--on-accent);
	}

	.ladder__step--next {
		border-style: solid;
		border-color: var(--line);
		color: var(--text);
	}

	.giants {
		display: grid;
		gap: 2px;
	}

	.giants__row {
		display: grid;
		grid-template-columns: 2.4em 1fr auto;
		align-items: baseline;
		gap: var(--space-2);
		padding: var(--space-1) var(--space-2);
		border-radius: var(--radius-small);
		font-size: var(--text-body);
	}

	.giants__row:nth-child(odd) {
		background: var(--win-alt);
	}

	.giants__row.giants__row--you {
		background: var(--accent);
		color: var(--on-accent);
	}

	.giants__row--you .card__note {
		color: inherit;
	}

	@keyframes ready {
		50% {
			scale: 1.015;
		}
	}
</style>
