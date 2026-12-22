<script lang="ts">
	import { CLOCK, COINS } from '../core/tuning.ts';
	import type { Charm, Special } from '../core/types.ts';
	import PieceArt from './PieceArt.svelte';
	import Screen from './Screen.svelte';

	let { onBack }: { onBack: () => void } = $props();

	const SPECIALS: { name: string; charm: Charm | null; special: Special; how: string; does: string }[] = [
		{ name: 'Comet', charm: 'star', special: 'comet-row', how: 'Match 4 in a line', does: 'Match it to clear its whole row or column. The tail shows which way.' },
		{ name: 'Supernova', charm: 'ringed', special: 'supernova', how: 'Match an L, T or plus shape', does: 'Match it to clear everything around it.' },
		{ name: 'Moonstone', charm: null, special: 'moonstone', how: 'Match 5 in a line', does: 'Swap it with any charm to clear that charm everywhere.' },
	];
</script>

<Screen title="How to play" {onBack}>
	<section class="prose">
		<h2>The basics</h2>
		<p>Swipe a charm to swap it with its neighbor, or tap one and then the other. Line up three or more of the same charm to clear them. A swap that lines up nothing slides back.</p>
		<h2>Specials</h2>
		<ul class="special-list">
			{#each SPECIALS as item (item.name)}
				<li>
					<span class="special-art"><PieceArt charm={item.charm} special={item.special} /></span>
					<span><b>{item.name}</b><small>{item.how}</small>{item.does}</span>
				</li>
			{/each}
		</ul>
		<p>Swap two specials with each other for a bigger blast.</p>
		<h2>The moon</h2>
		<p>Every charm you clear fills the moon. When it is full it wakes up and drops a free moonstone. Each moon takes a little longer than the last.</p>
		<h2>Modes</h2>
		<ul>
			<li><b>Classic:</b> play until there are no moves left.</li>
			<li><b>Timed:</b> {CLOCK.startSeconds} seconds. A comet adds {CLOCK.comet}, a supernova {CLOCK.supernova} and a moonstone {CLOCK.moonstone}. The clock waits while charms fall.</li>
			<li><b>Zen:</b> no clock and no losing. With no moves left, the board mixes itself. Pause and pick End game to collect your coins.</li>
		</ul>
		<h2>Coins</h2>
		<p>At the end of a game you get 1 coin for every {COINS.pointsEach} points, and {COINS.newBest} more for a new best score.</p>
		<h2>Keys</h2>
		<p>Arrows move. Enter or Space picks a charm up, and an arrow then swaps it. Esc pauses.</p>
	</section>
</Screen>
