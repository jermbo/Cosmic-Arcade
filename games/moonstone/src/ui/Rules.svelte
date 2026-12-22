<script lang="ts">
	import { CLOCK, COINS } from '../core/tuning.ts';
	import { PHASE_COUNT } from '../core/rooms.ts';
	import type { Stone, Special } from '../core/types.ts';
	import PieceArt from './PieceArt.svelte';
	import Screen from './Screen.svelte';

	let { onBack }: { onBack: () => void } = $props();

	const SPECIALS: { name: string; stone: Stone | null; special: Special; how: string; does: string }[] = [
		{ name: 'Comet', stone: 'amber', special: 'comet-row', how: 'Match 4 in a line', does: 'Match it to clear its whole row or column. The tail shows which way.' },
		{ name: 'Supernova', stone: 'amethyst', special: 'supernova', how: 'Match an L, T or plus shape', does: 'Match it to clear everything around it.' },
		{ name: 'Moonstone', stone: null, special: 'moonstone', how: 'Match 5 in a line', does: 'Swap it with any stone to clear that stone everywhere.' },
	];
</script>

<Screen title="How to play" {onBack}>
	<section class="prose">
		<h2>The basics</h2>
		<p>Swipe a stone to swap it with its neighbor, or tap one and then the other. Line up three or more of the same stone to clear them. A swap that lines up nothing slides back.</p>
		<h2>Specials</h2>
		<ul class="special-list">
			{#each SPECIALS as item (item.name)}
				<li>
					<span class="special-art"><PieceArt stone={item.stone} special={item.special} /></span>
					<span><b>{item.name}</b><small>{item.how}</small>{item.does}</span>
				</li>
			{/each}
		</ul>
		<p>Swap two specials with each other for a bigger blast.</p>
		<h2>The moon</h2>
		<p>Every stone you clear fills the moon. It is one big moonstone. When it is full, it drops a free moonstone on the board and opens a door to the next floor. Each moon takes a little longer than the last.</p>
		<p>On the way it goes through {PHASE_COUNT} phases, shown in the row at the top. With each one you go a bit deeper into the room. Every floor is a different room. Tap during a flight to go faster.</p>
		<h2>Modes</h2>
		<ul>
			<li><b>Classic:</b> play until there are no moves left.</li>
			<li><b>Timed:</b> {CLOCK.startSeconds} seconds. A comet adds {CLOCK.comet}, a supernova {CLOCK.supernova} and a moonstone {CLOCK.moonstone}. The clock waits while stones fall.</li>
			<li><b>Zen:</b> no clock and no losing. With no moves left, the board mixes itself. Pause and pick End game to collect your coins.</li>
		</ul>
		<h2>Coins</h2>
		<p>At the end of a game you get 1 coin for every {COINS.pointsEach} points, and {COINS.newBest} more for a new best score.</p>
		<h2>Keys</h2>
		<p>Arrows move. Enter or Space picks a stone up, and an arrow then swaps it. Esc pauses.</p>
	</section>
</Screen>
