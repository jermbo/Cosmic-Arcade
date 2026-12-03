<script lang="ts">
	import { CAST, IPO_TEAM } from '#catalog';
	import { TEXT } from '#config/words/screens.ts';
	import { sounds } from '../audio/sounds.ts';
	import { formatNumber, formatPercent, formatTime } from '../game/format.ts';
	import { bigTechList } from '../game/ipo.ts';
	import { session } from '../state/session.svelte.ts';
	import Person from './art/Person.svelte';
	import { confetti } from './fx.ts';

	const result = $derived(session.ipoResult!);
	const before = $derived(session.recordsBefore);
	const fastest = $derived(before.fastestIpo === null || result.seconds < before.fastestIpo);
	const biggest = $derived(result.value > before.biggestValue);
	// Your company, with two places above it and two below.
	const neighbours = $derived(bigTechList(result.company, result.value).slice(Math.max(0, result.rank - 3), result.rank + 2));
	const rows = $derived([
		{ label: TEXT.ipo.time, value: formatTime(result.seconds), best: fastest },
		{ label: TEXT.ipo.earned, value: `${TEXT.currency}${formatNumber(result.earned)}`, best: false },
		{ label: TEXT.ipo.team, value: formatNumber(result.team), best: false },
		{ label: TEXT.ipo.features, value: formatNumber(result.features), best: false },
		{ label: TEXT.ipo.squashed, value: formatNumber(result.squashed), best: result.squashed > before.mostSquashed },
		{ label: TEXT.ipo.conflicts, value: formatNumber(result.conflicts), best: false },
		{ label: TEXT.ipo.taps, value: formatNumber(result.taps), best: false },
	]);

	$effect(() => {
		sounds.bell();
		confetti(100);
		const timer = setTimeout(() => confetti(60), 1200);
		return () => clearTimeout(timer);
	});
</script>

<main class="ipo">
	<div class="ipo__page">
		<header class="ipo__top">
			<svg class="bell" viewBox="-40 -10 80 76" aria-hidden="true">
				<g class="bell__swing">
					<path d="M0 -6V4M-24 44C-16 36 -22 6 0 4C22 6 16 36 24 44Z" fill="var(--line)" />
					<circle cy="52" r="7" fill="var(--text)" />
					<path d="M-12 16C-8 10 -2 9 2 9" fill="none" stroke="#fff" stroke-width="3" />
				</g>
				<path class="bell__ring" d="M-32 20q-6 8 0 16M32 20q6 8 0 16" fill="none" stroke="var(--line)" />
			</svg>
			<h1 class="ipo__title">{TEXT.ipo.heading}</h1>
			<p class="ipo__company">{result.company}</p>
		</header>

		<section class="ipo__value">
			<p>{TEXT.ipo.value}</p>
			<p class="ipo__big number">{TEXT.currency}{formatNumber(result.value)}</p>
			{#if biggest}<span class="best">{TEXT.ipo.best}</span>{/if}
			<svg class="ticker" viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true">
				<path d="M0 46 14 42 24 44 38 34 50 38 66 28 78 31 94 22 108 27 126 15 140 19 156 10 170 14 186 4 200 2" />
			</svg>
			<p class="ipo__ticker number">{TEXT.ipo.ticker} ▲ {formatPercent(result.bonusAfter + 3.2)}</p>
		</section>

		<dl class="ipo__stats">
			{#each rows as row, index (row.label)}
				<div class="ipo__stat" style:animation-delay={`${0.4 + index * 0.1}s`}>
					<dt>{row.label}</dt>
					<dd class="number">{row.value}</dd>
					{#if row.best}<span class="best">{TEXT.ipo.best}</span>{/if}
				</div>
			{/each}
		</dl>

		<section class="ipo__bonus">
			<p class="ipo__shares number">+{result.newShares}</p>
			<p>{TEXT.ipo.shares}</p>
			<p><strong>{TEXT.ipo.bonus(formatPercent(result.bonusAfter))}</strong></p>
			<p>{TEXT.ipo.away(formatTime(result.awayBefore), formatTime(result.awayAfter))}</p>
			<p>{TEXT.ipo.becomes(result.tier)}</p>
		</section>

		<section class="ipo__rank">
			<h2>{TEXT.ipo.rank(result.rank)}</h2>
			<ol>
				{#each neighbours as entry (entry.name)}
					<li class={entry.you ? 'ipo__you' : undefined}>
						<span class="number">#{entry.rank}</span><span>{entry.name}</span><span class="number">{TEXT.currency}{formatNumber(entry.value)}</span>
					</li>
				{/each}
			</ol>
		</section>

		<svg class="ipo__team" viewBox="0 0 420 70" role="img" aria-label={TEXT.spoken.team}>
			{#each IPO_TEAM as id, i (id)}
				<g transform={`translate(${30 + i * 60} 66)`}><Person person={CAST[id]} standing delay={i * 0.3} party /></g>
			{/each}
		</svg>

		<button type="button" class="button button--primary ipo__next" onclick={() => session.startBiggerCompany()}>{TEXT.ipo.next}</button>
	</div>
</main>

<style>
	.ipo {
		height: 100%;
		overflow-y: auto;
		background: var(--desk);
		color: var(--text);
		font-family: var(--font-body);
		container-type: inline-size;
	}

	.ipo__page {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
		align-content: start;
		gap: var(--space-4);
		max-width: 52rem;
		margin-inline: auto;
		padding: var(--space-5) var(--space-4);
	}

	.ipo__top,
	.ipo__team,
	.ipo__next {
		grid-column: 1 / -1;
	}

	.ipo__top {
		display: grid;
		justify-items: center;
		text-align: center;
	}

	.ipo__title {
		font-family: var(--font-display);
		font-size: clamp(1.75rem, 8cqi, 3rem);
		line-height: 1.1;
	}

	.ipo__company {
		color: var(--muted);
		font-size: var(--text-title);
	}

	.bell {
		width: 96px;
		stroke: var(--art-line);
		stroke-width: 2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.bell__swing {
		transform-origin: 0 -6px;
		animation: swing 0.9s ease-in-out 5 alternate;
	}

	.bell__ring {
		animation: flash 0.45s steps(2) 10;
	}

	.ipo__value,
	.ipo__bonus,
	.ipo__rank,
	.ipo__stats {
		display: grid;
		align-content: start;
		gap: var(--space-2);
		margin: 0;
		padding: var(--space-4);
		border: var(--line-w) solid var(--line);
		border-radius: var(--radius);
		background: var(--win);
		box-shadow: var(--shadow);
		text-align: center;
	}

	.ipo__big,
	.ipo__shares {
		color: var(--money);
		font-size: var(--text-hero);
		font-weight: 700;
		line-height: 1;
	}

	.ticker {
		width: 100%;
		height: 70px;
		fill: none;
		stroke: var(--good);
		stroke-width: 3;
		stroke-linejoin: round;
	}

	.ticker path {
		vector-effect: non-scaling-stroke;
		stroke-dasharray: 900;
		animation: draw 2s 0.3s ease-out both;
	}

	.ipo__ticker {
		color: var(--good);
		font-weight: 700;
	}

	.ipo__stat {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-2);
		padding-block: 2px;
		text-align: start;
		animation: row 0.4s var(--spring) both;
	}

	.ipo__stat dt {
		margin-inline-end: auto;
		font-size: var(--text-body);
	}

	.ipo__stat dd {
		margin: 0;
		font-size: var(--text-large);
		font-weight: 700;
	}

	.best {
		justify-self: center;
		padding: 1px var(--space-2);
		border-radius: 99px;
		background: var(--theirs);
		color: var(--on-side);
		font-size: var(--text-small);
		font-weight: 700;
		animation: stamp 0.5s 1.2s var(--spring) both;
	}

	.ipo__rank ol {
		display: grid;
		gap: 2px;
	}

	.ipo__rank li {
		display: grid;
		grid-template-columns: 2.6em 1fr auto;
		gap: var(--space-2);
		padding: var(--space-1) var(--space-2);
		border-radius: var(--radius-small);
		text-align: start;
	}

	.ipo__rank li.ipo__you {
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 700;
	}

	.ipo__team {
		width: min(100%, 30rem);
		justify-self: center;
		overflow: visible;
	}

	.ipo__next {
		justify-self: center;
		min-width: min(100%, 20rem);
	}

	@keyframes swing {
		from {
			rotate: -22deg;
		}
		to {
			rotate: 22deg;
		}
	}

	@keyframes flash {
		50% {
			opacity: 0;
		}
	}

	@keyframes draw {
		from {
			stroke-dashoffset: 900;
		}
	}

	@keyframes row {
		from {
			translate: -24px 0;
			opacity: 0;
		}
	}

	@keyframes stamp {
		from {
			scale: 3;
			opacity: 0;
		}
	}
</style>
