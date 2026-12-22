<script lang="ts">
	import { CAST } from '#catalog';
	import { CONFLICTS } from '#config/progression/pace.ts';
	import { TEXT } from '#config/words/screens.ts';
	import { conflictById } from '../../game/conflicts.ts';
	import { session } from '../../state/session.svelte.ts';
	import Avatar from '../art/Avatar.svelte';
	import Icon from '../art/Icon.svelte';

	/** Two teammates clash. The card waits at the side, and the game goes on. */
	const current = $derived(session.game?.conflict ?? null);
	const conflict = $derived(current ? conflictById(current.id) : undefined);
	const secondsLeft = $derived(Math.ceil(current?.timeLeft ?? 0));
</script>

{#if conflict && current}
	{#if session.conflictHidden}
		<button type="button" class="pill" onclick={() => (session.conflictHidden = false)}>{TEXT.conflict.show(secondsLeft)}</button>
	{:else}
		{#key conflict.id}
			<section class="conflict" aria-label={TEXT.conflict.heading}>
				<div class="conflict__head">
					<h2 class="conflict__title">{TEXT.conflict.heading}</h2>
					<span class="conflict__file">{conflict.file}</span>
					<button type="button" class="conflict__hide" aria-label={TEXT.conflict.later} onclick={() => (session.conflictHidden = true)}>
						<Icon name="minimize" size={18} />
					</button>
				</div>
				<div class="conflict__sides">
					{#each ['mine', 'theirs'] as const as side (side)}
						{@const choice = conflict[side]}
						{@const person = side === 'mine' ? conflict.a : conflict.b}
						<button type="button" class={['side', `side--${side}`]} data-side={side} onclick={() => session.settle(side)}>
							<span class="side__who">
								<Avatar id={person} size={26} />
								<span class="side__mark">{side === 'mine' ? '<<<' : '>>>'} {CAST[person].name.split(' ')[0]}</span>
							</span>
							<code class="side__line">{choice.line}</code>
							<span class="side__pick">{TEXT.conflict[side]}</span>
							<span class="side__promise">{choice.promise}</span>
						</button>
					{/each}
				</div>
				<div class="conflict__timer" role="timer" aria-label={TEXT.conflict.timer(secondsLeft)}>
					<div class="conflict__fill" style:transform={`scaleX(${current.timeLeft / CONFLICTS.patience})`}></div>
				</div>
			</section>
		{/key}
	{/if}
{/if}

<style>
	.conflict {
		width: min(100% - 12px, 32rem);
		overflow: hidden;
		border: 3px solid #14101f;
		border-radius: var(--radius);
		background: #1b1730;
		box-shadow: 0 8px 0 rgb(0 0 0 / 0.4);
		color: #ffffff;
		pointer-events: auto;
		animation: crash 0.6s var(--spring);
	}

	.conflict__head {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding-inline-start: var(--space-3);
		background: repeating-linear-gradient(115deg, #ffe45c 0 12px, #ffd21f 12px 24px);
		color: #14101f;
	}

	.conflict__title {
		font-family: 'Pixelify Sans', monospace;
		font-size: var(--text-large);
		font-weight: 500;
		white-space: nowrap;
	}

	.conflict__file {
		min-width: 0;
		overflow: hidden;
		font-family: 'DM Mono', monospace;
		font-size: var(--text-small);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.conflict__hide {
		display: grid;
		place-items: center;
		width: var(--tap-size);
		height: 34px;
		margin-inline-start: auto;
	}

	.conflict__sides {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-2);
		padding: var(--space-2) var(--space-2) var(--space-1);
	}

	.side {
		display: grid;
		grid-template-rows: auto 1fr auto auto;
		justify-items: center;
		gap: 2px;
		min-width: 0;
		padding: var(--space-1) var(--space-2);
		border: 3px solid #14101f;
		border-radius: var(--radius-small);
		color: var(--on-side);
		text-align: center;
		transition: translate var(--quick);
	}

	.side:active {
		translate: 0 3px;
	}

	.side--mine {
		background: var(--mine);
	}

	.side--theirs {
		background: var(--theirs);
	}

	.side__who {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		justify-self: start;
	}

	.side__mark {
		font-family: 'DM Mono', monospace;
		font-size: var(--text-small);
		font-weight: 500;
	}

	.side__line {
		align-self: center;
		justify-self: stretch;
		padding: var(--space-1);
		border-radius: 3px;
		background: #14101f;
		color: #fff6df;
		font-family: 'DM Mono', monospace;
		font-size: var(--text-small);
		line-height: 1.3;
		overflow-wrap: anywhere;
	}

	.side__pick {
		font-family: 'Pixelify Sans', monospace;
		font-size: var(--text-large);
		font-weight: 700;
		line-height: 1.2;
	}

	.side__promise {
		font-size: var(--text-small);
		font-weight: 700;
		line-height: 1.25;
	}

	.conflict__timer {
		height: 6px;
		background: #14101f;
	}

	.conflict__fill {
		height: 100%;
		background: #ffe45c;
		transform-origin: left;
		transition: transform 0.2s linear;
	}

	.pill {
		min-height: var(--tap-size);
		padding: 0 var(--space-4);
		border: 3px solid #14101f;
		border-radius: 99px;
		background: #ffe45c;
		box-shadow: 0 4px 0 rgb(0 0 0 / 0.35);
		color: #14101f;
		font-family: 'Pixelify Sans', monospace;
		font-size: var(--text-large);
		font-weight: 500;
		pointer-events: auto;
		animation: crash 0.4s var(--spring);
	}

	/* On a short screen the lines of code go, so the key stays in reach. */
	@container (max-height: 640px) {
		.conflict__file,
		.side__line {
			display: none;
		}

		.conflict__hide {
			height: 28px;
		}

		.side {
			grid-template-rows: auto auto auto;
		}

		.side__who {
			justify-self: center;
		}
	}

	@keyframes crash {
		from {
			translate: 0 60px;
			rotate: -3deg;
			opacity: 0;
		}
	}
</style>
