<script lang="ts">
	import { MANAGER_LIST, ROUNDS, WORKERS, type WorkerDef } from '#catalog';
	import { TEXT } from '#config/words/screens.ts';
	import { formatNumber, formatPercent, formatRate } from '../../game/format.ts';
	import { affordableHires, hirePrice, milestoneProgress, nextMilestone } from '../../game/prices.ts';
	import { workerUpgrade } from '../../game/upgrades.ts';
	import { session } from '../../state/session.svelte.ts';
	import Avatar from '../art/Avatar.svelte';
	import Icon from '../art/Icon.svelte';
	import Amount, { type BuyAmount } from './Amount.svelte';
	import BuyButton from './BuyButton.svelte';
	import Upgrade from './Upgrade.svelte';
	import Window from './Window.svelte';

	let { onminimize }: { onminimize?: () => void } = $props();

	const FIRST_MANAGER_ROUND = Math.min(...MANAGER_LIST.map((manager) => manager.unlockRound));

	let amount = $state<BuyAmount>(1);

	const game = $derived(session.game!);
	const now = $derived(session.rates!);
	const open = $derived(WORKERS.filter((worker) => game.round >= worker.unlockRound));
	const nextLocked = $derived(WORKERS.find((worker) => game.round < worker.unlockRound));
	const managers = $derived(MANAGER_LIST.filter((manager) => game.round >= manager.unlockRound));

	/** How many the button hires now. "Max" shows one when you cannot pay for any. */
	function count(worker: WorkerDef): number {
		if (amount !== 'max') return amount;
		return Math.max(1, affordableHires(worker, game.workers[worker.id], game.money));
	}

	function output(worker: WorkerDef): string {
		const owned = game.workers[worker.id];
		if (worker.code) {
			if (owned === 0) return TEXT.team.eachCode(formatRate(worker.code * now.prestige));
			const line = `${TEXT.team.eachCode(formatRate(now.workerCode[worker.id] / owned))} · ${TEXT.team.allCode(formatRate(now.workerCode[worker.id]))}`;
			return worker.fixes ? `${line} · ${TEXT.team.allFix(formatRate(1 / (worker.fixes * owned)))}` : line;
		}
		const power = now.workerPower[worker.id];
		if (worker.squash) return TEXT.team.eachSquash(formatRate(1 / (worker.squash * power)));
		return TEXT.team.eachIncome(formatPercent((worker.incomeBonus ?? 0) * power));
	}
</script>

<Window title={TEXT.team.heading} icon="team" name="team" {onminimize}>
	<div class="stack">
		<div class="section-title">
			<h3>{TEXT.team.people}</h3>
			<Amount bind:value={amount} label={TEXT.team.amount} />
		</div>

		<ul class="cards">
			{#each open as worker (worker.id)}
				{@const owned = game.workers[worker.id]}
				{@const hires = count(worker)}
				{@const mark = nextMilestone(owned)}
				{@const upgrade = workerUpgrade(game, worker.id)}
				<li class="card" data-worker={worker.id}>
					<div class="card__head">
						<Avatar id={worker.cast} size={48} />
						<div class="card__names">
							<h4 class="card__title">{worker.name}</h4>
							<p class="card__note">{output(worker)}</p>
						</div>
						<p class="card__count" aria-label={`${owned} ${TEXT.team.owned}`}>{owned}</p>
					</div>
					<p class="card__note">{worker.blurb}</p>
					<div class="team__buy">
						<div class="team__milestone">
							{#if mark}
								<div class="meter"><div class="meter__fill meter__fill--good" style:transform={`scaleX(${milestoneProgress(owned)})`}></div></div>
								<span class="card__note">{TEXT.team.milestone(mark)}</span>
							{/if}
						</div>
						<BuyButton
							label={hires > 1 ? `${TEXT.team.hire} ${formatNumber(hires)}` : TEXT.team.hire}
							price={hirePrice(worker, owned, hires)}
							have={game.money}
							tutorial={`hire-${worker.id}`}
							onbuy={() => session.hire(worker.id, hires)}
						/>
					</div>
					{#if upgrade}
						<Upgrade {upgrade} money={game.money} onbuy={session.buyUpgrade} />
					{/if}
				</li>
			{/each}
			{#if nextLocked}
				<li class="card card--locked">
					<Icon name="lock" />
					<p><strong>{nextLocked.name}</strong><br />{TEXT.team.locked(ROUNDS[nextLocked.unlockRound].name)}</p>
				</li>
			{/if}
		</ul>

		<h3 class="section-title">{TEXT.team.managers}</h3>
		<ul class="cards">
			{#each managers as manager (manager.id)}
				{@const hired = manager.id in game.managers}
				{@const working = game.managers[manager.id] === true}
				<li class="card">
					<div class="card__head">
						<Avatar id={manager.cast} size={48} />
						<div class="card__names">
							<h4 class="card__title">{manager.title}</h4>
							<p class="card__note">{manager.chore}</p>
						</div>
						{#if hired}
							<button
								type="button"
								role="switch"
								class="switch"
								aria-checked={working}
								aria-label={`${manager.title}: ${manager.chore}`}
								onclick={() => session.toggleManager(manager.id)}
							>
								<span class="switch__track" aria-hidden="true"><span class="switch__knob"></span></span>
								<span class="switch__text">{working ? TEXT.team.working : TEXT.team.paused}</span>
							</button>
						{/if}
					</div>
					<p class="card__note">{manager.blurb}</p>
					{#if !hired}
						<BuyButton label={TEXT.team.hireManager} price={manager.cost} have={game.money} onbuy={() => session.hireManager(manager.id)} />
					{/if}
				</li>
			{:else}
				<li class="card card--locked">
					<Icon name="lock" />
					<p>{TEXT.team.noManagers(ROUNDS[FIRST_MANAGER_ROUND].name)}</p>
				</li>
			{/each}
		</ul>
	</div>
</Window>

<style>
	.team__buy {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}

	.team__milestone {
		display: grid;
		flex: 1;
		gap: var(--space-1);
	}

	/* Track 46 by 26 with its border inside. The knob is 18, with a gap of 2 on each side, and travels 20. */
	.switch {
		display: grid;
		justify-items: center;
		gap: 2px;
		min-width: 56px;
		min-height: var(--tap-size);
		font-size: var(--text-small);
	}

	.switch__track {
		position: relative;
		width: 46px;
		height: 26px;
		border: 2px solid var(--line);
		border-radius: 99px;
		background: var(--track);
		transition: background var(--quick);
	}

	.switch__knob {
		position: absolute;
		top: 2px;
		left: 2px;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: var(--text);
		transition: translate var(--move) var(--spring);
	}

	.switch[aria-checked='true'] .switch__track {
		background: var(--accent);
	}

	.switch[aria-checked='true'] .switch__knob {
		background: var(--on-accent);
		translate: 20px 0;
	}
</style>
