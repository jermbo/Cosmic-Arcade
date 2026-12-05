<script lang="ts">
	import Page from './Page.svelte';

	let { onBack }: { onBack: () => void } = $props();
</script>

<Page title="How to play" {onBack}>
	<section class="prose">
		<h2>The rules</h2>
		<ul>
			<li>Each color has two dots. Draw a line to join them.</li>
			<li>Lines can't cross or share a square.</li>
			<li>Fill every square on the board to win.</li>
		</ul>
		<h2>Drawing</h2>
		<ul>
			<li>Drag from a dot. Drag back to shorten the line.</li>
			<li>Draw over another line to cut it. If you pull back before you let go, it comes back.</li>
			<li>Drag from the middle of a line to change it from there. Tap a dot to clear its line.</li>
		</ul>
		<h2>Endless</h2>
		<ul>
			<li>Clock run: solve boards before time runs out. Each one adds time, and they grow. When time runs out, the answer to the last board draws itself in.</li>
			<li>Today’s clock: a Clock run with the same boards for everyone today. Your best run of the day counts, and it keeps your streak.</li>
			<li>Road trip: the red line is the road. It leaves on the right, and the next board starts there. No clock. Each trip follows a route: reach a place to get its postcard, and reach the last place to finish the trip.</li>
		</ul>
		<h2>Coins</h2>
		<p>Every solved puzzle earns coins. You get more for bigger boards, no hints, perfect lines (each color drawn in one go), a new best time and your daily streak. Spend them in the shop.</p>
		<h2>Keys</h2>
		<p>Arrows move. Space or Enter picks up a line and drops it. Z undoes, H gives a hint, Esc goes back.</p>
	</section>
</Page>
