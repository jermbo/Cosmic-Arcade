<script lang="ts">
	import { EARN } from '../app/shop.ts';
	import Screen from './Screen.svelte';

	let { onBack }: { onBack: () => void } = $props();
</script>

<Screen title="How to play" {onBack}>
	<section class="prose">
		<h2>The game</h2>
		<ul>
			<li>You and the rival each hide five toy boats on a 10×10 harbor: a Ferry (5), a Trawler (4), a Sailboat (3), a Tug (3) and a Dinghy (2).</li>
			<li>Boats lie across or up and down. They may touch, but not overlap.</li>
			<li>Take turns. Tap a cell in their harbor to cast a lantern there. A hit lets you shoot again. A miss passes the turn.</li>
			<li>A hit lights a lantern. When every cell of a boat is hit, it sinks.</li>
			<li>Sink all five of their boats before they sink yours.</li>
		</ul>
		<h2>Ripples</h2>
		<p>A miss sends out a ripple. Its number is how many boat cells are in the 8 cells around it. A ripple of 0 means all 8 are water, and Bobble shades them for you (you can turn this off in Settings).</p>
		<h2>Charms</h2>
		<p>Each boat you sink gives you a random charm. Tap a charm, then tap their harbor.</p>
		<ul>
			<li><b>Flare</b> shoots a whole 3×3 area. It always ends your turn, even if it hits.</li>
			<li><b>Spyglass</b> sees a cell and the 4 cells beside it, and marks each one boat or water. Try it on a lone hit to see which way the boat runs. It keeps your turn, so you still shoot after it.</li>
			<li><b>Gull</b> counts the boat cells in one row. It keeps your turn too. The row stays tinted, and the gull perched at its end counts down as you find them. A check means the row is done.</li>
		</ul>
		<p>The rival plays by the same rules and finds charms too.</p>
		<h2>Coins</h2>
		<p>Each boat you sink earns {EARN.sink} Coins, win or lose. A win earns {EARN.win.easy} on Easy, {EARN.win.medium} on Medium and {EARN.win.hard} on Hard. A win in few shots earns a little more. Spend Coins on themes and paint sets in the shop.</p>
		<h2>Keys</h2>
		<p>Arrows move around their harbor, and Enter shoots. F, S and G pick a charm. Esc goes back.</p>
	</section>
</Screen>
