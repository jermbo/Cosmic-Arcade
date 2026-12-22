<!-- The strip of sky over the board: the score, the moon and the clock or the best score. -->
<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { formatScore } from '../app/modes.ts';
	import type { Tally } from '../core/types.ts';
	import Moon from './Moon.svelte';

	interface SkyProps {
		tally: Tally;
		moonGlows: boolean;
		calm: boolean;
		best: number;
		/** Milliseconds left, in the timed mode. */
		timeLeft: number | null;
		/** Seconds just won, to show beside the clock. */
		bonus: { id: number; seconds: number } | null;
	}

	let { tally, moonGlows, calm, best, timeLeft, bonus }: SkyProps = $props();
	const LOW_MS = 10_000;

	const score = Tween.of(() => tally.score, { duration: () => (calm ? 0 : 450) });
	const seconds = $derived(timeLeft === null ? 0 : Math.ceil(timeLeft / 1000));
	const clockText = $derived(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
</script>

<section class="sky card">
	<div class="stat">
		<span>Score</span>
		<b>{formatScore(Math.round(score.current))}</b>
	</div>
	<Moon lit={moonGlows ? 1 : tally.moon / tally.moonGoal} glowing={moonGlows} {calm} />
	<div class="stat end">
		{#if timeLeft === null}
			<span>Best</span>
			<b>{formatScore(Math.max(best, tally.score))}</b>
		{:else}
			<span>Time</span>
			<b class:low={timeLeft < LOW_MS}>{clockText}</b>
			{#if bonus}
				{#key bonus.id}<i class="bonus">+{bonus.seconds}s</i>{/key}
			{/if}
		{/if}
	</div>
</section>
