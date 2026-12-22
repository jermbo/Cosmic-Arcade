<script lang="ts">
	import { COMPUTERS, ROUNDS } from '#catalog';
	import { TEXT } from '#config/words/screens.ts';
	import { sounds } from '../../audio/sounds.ts';
	import { formatNumber } from '../../game/format.ts';
	import { session } from '../../state/session.svelte.ts';
	import { confetti } from '../fx.ts';

	/** The old computer switches off, and the new one boots. */
	const BOOT_MS = 900;

	const reveal = $derived(session.reveal!);
	const round = $derived(ROUNDS[reveal.round]);
	const era = $derived(COMPUTERS[reveal.round]);

	let go = $state<HTMLButtonElement>();

	$effect(() => {
		const timer = setTimeout(() => {
			sounds.boot();
			confetti(90);
			go?.focus({ preventScroll: true });
		}, BOOT_MS);
		return () => clearTimeout(timer);
	});
</script>

<div class="reveal" role="dialog" aria-modal="true" aria-label={TEXT.round.raised(round.name)}>
	<div class="reveal__tube" aria-hidden="true"></div>
	<div class="reveal__panel">
		<p class="reveal__boot">{era.system} · {era.boot}…</p>
		<div class="reveal__bar" aria-hidden="true"><div></div></div>
		<h2 class="reveal__title">{TEXT.round.raised(round.name)}</h2>
		<p class="reveal__cash number">{TEXT.round.cash(`+${TEXT.currency}${formatNumber(reveal.cash)}`)}</p>
		<p class="reveal__machine">{TEXT.round.newMachine(era.model)}<br />{TEXT.round.office(era.office)}</p>
		<h3 class="reveal__heading">{TEXT.round.unlocked}</h3>
		<ul class="reveal__list">
			{#each round.unlocks as unlock, index (unlock)}
				<li style:animation-delay={`${1.3 + index * 0.18}s`}>{unlock}</li>
			{/each}
		</ul>
		<button type="button" class="button button--primary button--wide" bind:this={go} onclick={() => (session.reveal = null)}>{TEXT.round.go}</button>
	</div>
</div>

<style>
	.reveal {
		position: absolute;
		inset: 0;
		z-index: 40;
		display: grid;
		place-items: center;
		padding: var(--space-4);
		overflow-y: auto;
		background: rgb(5 3 10 / 0.88);
		animation: dim 0.25s both;
	}

	.reveal__tube {
		position: absolute;
		inset: 0;
		background: #ffffff;
		pointer-events: none;
		animation: switch-off 0.75s ease-in both;
	}

	.reveal__panel {
		display: grid;
		gap: var(--space-2);
		width: min(100%, 26rem);
		margin: auto;
		padding: var(--space-5);
		border: var(--line-w) solid var(--line);
		border-radius: var(--radius);
		background: var(--win);
		box-shadow: var(--shadow);
		color: var(--text);
		text-align: center;
		animation: boot 0.6s 0.7s var(--spring) both;
	}

	.reveal__boot {
		color: var(--muted);
		font-family: 'DM Mono', monospace;
		font-size: var(--text-small);
	}

	.reveal__bar {
		height: 10px;
		overflow: hidden;
		border: var(--line-w) solid var(--line);
		border-radius: 99px;
	}

	.reveal__bar div {
		height: 100%;
		background: var(--accent);
		transform-origin: left;
		animation: load 1.1s 0.8s steps(12) both;
	}

	.reveal__title {
		font-family: var(--font-display);
		font-size: clamp(2rem, 10cqi, 2.75rem);
		line-height: 1.05;
	}

	.reveal__cash {
		color: var(--money);
		font-size: var(--text-title);
		font-weight: 700;
	}

	.reveal__machine {
		font-size: var(--text-body);
	}

	.reveal__heading {
		font-family: var(--font-display);
	}

	.reveal__list {
		display: grid;
		gap: var(--space-1);
	}

	.reveal__list li {
		padding: var(--space-1) var(--space-3);
		border: var(--line-w) solid var(--line-soft);
		border-radius: var(--radius-small);
		background: var(--win-alt);
		font-size: var(--text-body);
		animation: unlock 0.4s var(--spring) both;
	}

	@keyframes dim {
		from {
			opacity: 0;
		}
	}

	@keyframes switch-off {
		0% {
			clip-path: inset(0);
			opacity: 0;
		}
		15% {
			opacity: 0.9;
		}
		55% {
			clip-path: inset(49.6% 0);
			opacity: 1;
		}
		100% {
			clip-path: inset(49.8% 50%);
			opacity: 0;
		}
	}

	@keyframes boot {
		from {
			scale: 0.7;
			opacity: 0;
		}
	}

	@keyframes load {
		from {
			transform: scaleX(0);
		}
	}

	@keyframes unlock {
		from {
			translate: 0 16px;
			opacity: 0;
		}
	}
</style>
