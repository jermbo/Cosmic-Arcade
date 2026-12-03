<script lang="ts">
	import { TEXT } from '#config/words/screens.ts';
	import { formatNumber, formatPercent, formatRate } from '../game/format.ts';
	import { canRaise, isIpoNext, nextRound, roundPart } from '../game/funding.ts';
	import { session } from '../state/session.svelte.ts';
	import { settings } from '../state/settings.svelte.ts';
	import Icon from './art/Icon.svelte';

	const game = $derived(session.game!);
	const now = $derived(session.rates!);
	const round = $derived(nextRound(game));
	const ready = $derived(canRaise(game));
	const part = $derived(roundPart(game));
	const muted = $derived(settings.current.muted);
</script>

<header class="hud">
	<div class="hud__grid">
		<div class="stat stat--money" data-fx="money-count">
			<span class="visually-hidden">{TEXT.hud.money}</span>
			<span class="stat__value">{TEXT.currency}{formatNumber(game.money)}</span>
			<span class="stat__rate">+{TEXT.currency}{formatRate(now.income)}{TEXT.hud.perSecond}</span>
		</div>
		<div class="stat stat--code" data-fx="code-count">
			<span class="visually-hidden">{TEXT.hud.code}</span>
			<span class="stat__value"><Icon name="code" size={18} />{formatNumber(game.code)}</span>
			<span class="stat__rate">+{formatRate(now.code)}{TEXT.hud.perSecond}</span>
		</div>
		<div class="hud__tools">
			<button type="button" class="tool" aria-label={TEXT.hud.sound} aria-pressed={!muted} onclick={() => settings.change({ muted: !muted })}>
				<Icon name={muted ? 'mute' : 'sound'} />
			</button>
			<button type="button" class="tool" aria-label={TEXT.hud.menu} onclick={() => (session.dialog = 'settings')}>
				<Icon name="menu" />
			</button>
		</div>
		<div class="hud__row">
			{#if round}
				<button type="button" class={['goal', ready && 'goal--ready']} onclick={() => session.showApp('funding')}>
					<span class="goal__fill" style:transform={`scaleX(${part})`} aria-hidden="true"></span>
					<Icon name="funding" size={16} />
					<span class="goal__name">{round.name}</span>
					<span class="goal__part">{ready ? (isIpoNext(game) ? TEXT.hud.readyIpo : TEXT.hud.ready) : formatPercent(Math.floor(part * 100) / 100)}</span>
				</button>
			{/if}
			{#if now.bugPenalty > 0}
				<button type="button" class="slow" onclick={() => session.hitOldestBug()}>
					<Icon name="bug" size={18} />
					<span>−{formatPercent(now.bugPenalty)}</span>
					<span class="visually-hidden">{TEXT.hud.bugsSlow(formatPercent(now.bugPenalty))}. {TEXT.hud.squashNext}</span>
				</button>
			{/if}
		</div>
	</div>
</header>

<style>
	.hud {
		background: var(--bar);
		border-bottom: var(--line-w) solid var(--line);
		color: var(--bar-text);
		container-type: inline-size;
	}

	.hud__grid {
		display: grid;
		grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--space-1) var(--space-3);
		padding: var(--space-2) var(--space-2) var(--space-1);
	}

	.stat {
		display: grid;
		min-width: 0;
		line-height: 1.05;
	}

	.stat__value {
		display: flex;
		align-items: center;
		gap: var(--space-1);
		font-family: var(--font-number);
		font-size: clamp(1.5rem, 7.5cqi, 2.125rem);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.stat--code .stat__value {
		font-size: clamp(1.25rem, 5.8cqi, 1.75rem);
	}

	.stat__rate {
		font-family: var(--font-number);
		font-size: var(--text-small);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		opacity: 0.8;
		white-space: nowrap;
	}

	.hud__tools {
		display: flex;
		gap: var(--space-1);
	}

	.tool {
		display: grid;
		place-items: center;
		width: var(--tap-size);
		height: var(--tap-size);
		border: var(--line-w) solid currentColor;
		border-radius: var(--radius-small);
	}

	.hud__row {
		display: flex;
		grid-column: 1 / -1;
		gap: var(--space-2);
		min-height: 30px;
	}

	.goal {
		position: relative;
		display: flex;
		flex: 1;
		align-items: center;
		gap: var(--space-2);
		min-width: 0;
		min-height: 30px;
		padding: 0 var(--space-3);
		overflow: hidden;
		border: var(--line-w) solid var(--line);
		border-radius: 99px;
		background: var(--win);
		color: var(--text);
		font-family: var(--font-display);
		font-size: var(--text-body);
		font-weight: var(--display-weight);
		isolation: isolate;
	}

	/* The bar looks small, and the finger gets a full target. */
	.goal::after,
	.slow::after {
		content: '';
		position: absolute;
		inset: -7px 0;
	}

	.goal__fill {
		position: absolute;
		inset: 0;
		z-index: -1;
		background: var(--track);
		transform-origin: left;
		transition: transform var(--move) linear;
	}

	.goal__name {
		white-space: nowrap;
	}

	.goal__part {
		margin-inline-start: auto;
		overflow: hidden;
		font-family: var(--font-number);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.goal--ready {
		background: var(--accent);
		color: var(--on-accent);
		animation: nudge 0.9s ease-in-out infinite;
	}

	.goal--ready .goal__fill {
		background: var(--gloss);
	}

	.slow {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--space-1);
		padding: 0 var(--space-3);
		border: 2px solid var(--bug-edge);
		border-radius: 99px;
		background: var(--bug-dark);
		color: #ffffff;
		font-family: var(--font-number);
		font-size: var(--text-body);
		font-weight: 700;
		animation: wiggle 0.6s ease-in-out;
	}

	/* With room to spare, all of it fits on one row. */
	@container (min-width: 640px) {
		.hud__grid {
			grid-template-columns: minmax(7rem, auto) minmax(6rem, auto) minmax(0, 1fr) auto;
			gap: var(--space-4);
			padding-inline: var(--space-3);
			padding-block: var(--space-2);
		}

		.hud__row {
			grid-column: 3;
			grid-row: 1;
		}

		.hud__tools {
			grid-column: 4;
			grid-row: 1;
		}
	}

	@container (min-width: 1000px) {
		.stat {
			grid-auto-flow: column;
			justify-content: start;
			align-items: baseline;
			gap: var(--space-2);
			min-width: 13rem;
		}

		.goal,
		.slow {
			min-height: 40px;
		}
	}

	@keyframes nudge {
		50% {
			scale: 1.02;
		}
	}

	@keyframes wiggle {
		25% {
			rotate: -7deg;
		}
		75% {
			rotate: 7deg;
		}
	}
</style>
