<!--
	What the solver found, and every way to solve the board.
	Puzzles are made so no line touches itself, and the check says if that gives one
	answer. The game accepts any full board, so every way listed here wins: step
	through them, each beside the first, with the squares that differ ringed.
-->
<script lang="ts">
	import type { SaveData } from '../app/save.ts';
	import type { Check } from '../core/code.ts';
	import { MAX_WAYS, difficulty, waysOf } from '../core/code.ts';
	import type { Pair } from '../core/types.ts';
	import Icon from './Icon.svelte';
	import LabBoard from './LabBoard.svelte';

	let { data, size, pairs, check }: { data: SaveData; size: number; pairs: Pair[]; check: Check } = $props();

	const hard = $derived(difficulty(size, check.guesses));
	const ways = $derived(waysOf(check));
	/** More ways may exist than were listed. */
	const more = $derived(check.loose.count >= MAX_WAYS || check.loose.gaveUp);
	const waysText = $derived(`${ways.length}${more ? '+' : ''}`);
	/** The way shown beside the first one (from 1). */
	let at = $state(1);
	$effect(() => {
		void check;
		at = 1;
	});

	/** Squares whose color differs between two ways. */
	function differ(a: number[][], b: number[][]) {
		const own = (ans: number[][]) => {
			const o = new Int8Array(size * size).fill(-1);
			ans.forEach((l, k) => l.forEach((c) => (o[c] = k)));
			return o;
		};
		const [x, y] = [own(a), own(b)];
		return Array.from({ length: size * size }, (_, i) => i).filter((i) => x[i] !== y[i]);
	}
	const flags = $derived(ways.length > 1 ? differ(ways[0], ways[at]) : []);
	const step = (d: number) => (at = 1 + ((at - 1 + d + (ways.length - 1)) % (ways.length - 1)));
</script>

{#if check.count === 0 && ways.length === 0}
	{#if check.gaveUp || check.loose.gaveUp}
		<p class="lab-verdict maybe"><b>Too big to check.</b> The solver ran out of time. Add more dots to narrow it down.</p>
	{:else}
		<p class="lab-verdict bad"><b>No answer.</b> These dots can't fill every square.</p>
	{/if}
{:else if check.count === 0}
	<p class="lab-verdict good">
		<b>Solvable ✓</b>
		<span>{ways.length === 1 ? 'One way' : `${waysText} ways`}, each with a line that touches itself</span>
	</p>
	<p class="lab-note">The game's own puzzles never need a line like that, but it counts as solved.</p>
{:else if check.count === 1}
	<p class="lab-verdict good">
		<b>One answer ✓</b>
		<span>{hard.label} for {size}×{size} · {check.guesses} solver guesses</span>
	</p>
	{#if ways.length > 1}
		<p class="lab-note">It can also be solved {ways.length - 1}{more ? '+' : ''} other way{ways.length === 2 ? '' : 's'}, with a line that touches itself. All of them win.</p>
	{/if}
{:else}
	<p class="lab-verdict maybe">
		<b>More than one answer.</b>
		<span>{waysText} ways to solve it. To narrow it down, add a dot on a ringed square.</span>
	</p>
{/if}

{#if check.count > 0 && check.short > 0}
	<p class="lab-note">{check.short} line{check.short === 1 ? ' is' : 's are'} only two squares long (dots side by side). Allowed, but dull.</p>
{/if}

{#if ways.length > 1}
	<div class="lab-ways">
		<div class="lab-two">
			<figure>
				<LabBoard {data} {size} {pairs} lines={ways[0]} {flags} label="Way 1" />
				<figcaption>Way 1{check.count === 1 ? ' · the answer' : ''}</figcaption>
			</figure>
			<figure>
				<LabBoard {data} {size} {pairs} lines={ways[at]} {flags} label={`Way ${at + 1}`} />
				<figcaption>Way {at + 1}</figcaption>
			</figure>
		</div>
		{#if ways.length > 2}
			<div class="lab-stepper">
				<button type="button" class="icon-btn" onclick={() => step(-1)} aria-label="The way before"><Icon name="back" /></button>
				<span>Way {at + 1} of {waysText}</span>
				<button type="button" class="icon-btn flip" onclick={() => step(1)} aria-label="The next way"><Icon name="back" /></button>
			</div>
		{/if}
		<p class="lab-note">The ringed squares differ from way 1.{more ? ` The list stops at ${MAX_WAYS}.` : ''}</p>
	</div>
{/if}
