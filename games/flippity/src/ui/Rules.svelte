<script lang="ts">
	import { HELP } from '../app/shop.ts';
	import Screen from './Screen.svelte';

	let { onBack }: { onBack: () => void } = $props();
</script>

<Screen title="How to play" {onBack}>
	<section class="prose">
		<h2>The rules</h2>
		<ul>
			<li>Dark goes first. Then you take turns.</li>
			<li>Put a pebble where it traps a line of the other color between it and one of yours. The line can go across, up and down, or on a slant.</li>
			<li>Every trapped line flips to your color, in all directions at once.</li>
			<li>If you can't trap anything, you pass. The other player goes again.</li>
			<li>When nobody can move, the player with more pebbles wins.</li>
		</ul>
		<h2>Tips</h2>
		<ul>
			<li>Corners can never be flipped. Try to take them.</li>
			<li>The squares next to an empty corner often give that corner away.</li>
			<li>Many pebbles early on is not always good. Fewer moves for the other player is.</li>
		</ul>
		<h2>Pips</h2>
		<p>Against a bot, good moves earn Pips: flip 5 or more at once, flip two or more lines at once, or take a corner. A win pays more against a stronger bot, and a 10×10 win pays extra. The Pips go to you at the end of the game. Spend them in the shop.</p>
		<h2>Help</h2>
		<p>
			Each game has one free undo and one free hint. After that, an undo costs {HELP.undoPrice} Pips and a hint costs {HELP.hintPrice}. Against a bot, undo takes back the bot's move and yours. Move dots, which show every legal move, are in Settings under
			Accessibility.
		</p>
		<h2>Keys</h2>
		<p>Arrows move. Enter or Space plays. Z undoes, H gives a hint, Esc goes back.</p>
	</section>
</Screen>
