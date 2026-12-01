<script lang="ts">
	import { AWAY_NOTES } from '#catalog';
	import { AWAY } from '#config/progression/pace.ts';
	import { TEXT } from '#config/words/screens.ts';
	import { formatNumber, formatPercent, formatTime } from '../../game/format.ts';
	import { session } from '../../state/session.svelte.ts';
	import Avatar from '../art/Avatar.svelte';
	import Dialog from './Dialog.svelte';

	const report = $derived(session.away!);
	const notes = AWAY_NOTES.filter((note) => (note.needs ?? []).every((worker) => (session.game?.workers[worker] ?? 0) > 0));
	const note = notes[Math.floor(Math.random() * notes.length)];

	// Rows with nothing to tell stay out.
	const rows = $derived(
		[
			{ label: TEXT.away.code, value: report.code },
			{ label: TEXT.away.squashed, value: report.squashed },
			{ label: TEXT.away.shipped, value: report.shipped },
			{ label: TEXT.away.hired, value: report.hired },
			{ label: TEXT.away.waiting, value: report.waiting },
		].filter((row) => row.value >= 1),
	);
</script>

<Dialog title={TEXT.away.heading}>
	<p class="card__note">{TEXT.away.time}: {formatTime(report.seconds)}</p>
	<p class="earned">
		<span class="earned__label">{TEXT.away.money}</span>
		<span class="earned__value number number--money">+{TEXT.currency}{formatNumber(report.money)}</span>
	</p>
	<ul class="rows">
		{#each rows as row, index (row.label)}
			<li class="rows__row" style:animation-delay={`${0.2 + index * 0.1}s`}>
				<span>{row.label}</span>
				<strong class="number">{formatNumber(row.value)}</strong>
			</li>
		{/each}
	</ul>
	<div class="story">
		<Avatar id="kettle" size={40} />
		<p>{note.text}</p>
	</div>
	<p class="card__note">
		{TEXT.away.rate(formatPercent(report.efficiency))}
		{#if report.seconds > AWAY.maxSeconds}{TEXT.away.capped(formatTime(AWAY.maxSeconds))}{/if}
	</p>
	<!-- svelte-ignore a11y_autofocus -->
	<button type="button" class="button button--primary" autofocus onclick={() => session.back()}>{TEXT.away.back}</button>
</Dialog>

<style>
	.earned {
		display: grid;
		justify-items: center;
		padding: var(--space-3);
		border: var(--line-w) solid var(--line);
		border-radius: var(--radius);
		background: var(--win-alt);
	}

	.earned__value {
		font-size: var(--text-hero);
		font-weight: 700;
		line-height: 1.1;
		animation: count 0.6s 0.15s var(--spring) both;
	}

	.rows {
		display: grid;
		gap: 2px;
	}

	.rows__row {
		display: flex;
		justify-content: space-between;
		gap: var(--space-3);
		padding: var(--space-1) var(--space-3);
		border-radius: var(--radius-small);
		background: var(--win-alt);
		font-size: var(--text-body);
		animation: row 0.35s var(--spring) both;
	}

	.story {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		font-size: var(--text-body);
		font-style: italic;
	}

	@keyframes count {
		from {
			scale: 0.3;
			opacity: 0;
		}
	}

	@keyframes row {
		from {
			translate: -24px 0;
			opacity: 0;
		}
	}
</style>
