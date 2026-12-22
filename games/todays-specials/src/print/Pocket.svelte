<script lang="ts">
	/**
	 * The pocket guide: eight small pages on one sheet. Printed, folded and cut once, it becomes a
	 * tiny book. The grid lies on its side on the paper, and the top row prints upside down, so
	 * that every page reads the right way up after folding.
	 */
	import type { Suit } from '../core/deck.ts';
	import { TABLES } from '../core/tables.ts';
	import SuitMark from '../ui/SuitMark.svelte';
	import Mini from './Mini.svelte';
	import Scene from './Scene.svelte';
</script>

{#snippet suits(rows: [Suit, string][])}
	<ul class="mini-suits">
		{#each rows as [suit, text], i (i)}
			<li><SuitMark {suit} />{text}</li>
		{/each}
	</ul>
{/snippet}

<section class="sheet pocket" aria-label="Pocket guide">
	<div class="spread">
		<Mini at={1}>
			<h2>Today's <span>Specials</span></h2>
			<Scene rank={2} />
			<p class="center">Pocket guide</p>
		</Mini>
		<Mini at={2} title="You need" icon="deck">
			<p>A deck of cards. A sketchbook. Pencils and markers. An index card.</p>
			<p><b>Red or black</b> picks a column. <b>Rank</b> picks the row. <b>Suit</b> says how.</p>
			<p>Deck empty? Shuffle and keep going.</p>
			<p>Playing alone? Decide everything yourself.</p>
		</Mini>
		<Mini at={3} title="1. Job" icon="job">
			<p>Four flips: who is hiring, the occasion, the place and the time.</p>
			<p>Time is your exploring flips:</p>
			<ul class="mini-clock">
				{#each TABLES.urgency.rows as [range, flips], i (i)}
					<li><span>{range}</span><b>{flips}</b></li>
				{/each}
			</ul>
		</Mini>
		<Mini at={4} title="2. Explore" icon="explore">
			<p>One flip, one situation.</p>
			{@render suits([
				['H', 'alive, friendly'],
				['D', 'alive, guarded'],
				['S', 'built, thriving'],
				['C', 'built, ruined'],
			])}
			<p>Decide what happens. Answer the card’s question. Got an ingredient? Write its name.</p>
		</Mini>
		<Mini at={5} title="3. Cook" icon="cook">
			<p>One card per ingredient, one cook at a time. No ingredients? One card.</p>
			<p><b>30 seconds.</b> Draw. Pass.</p>
			{@render suits([
				['H', 'a lot'],
				['D', 'a trace'],
				['S', 'front and center'],
				['C', 'barely there'],
			])}
			<p>Red is food. Black is the finish.</p>
		</Mini>
		<Mini at={6} title="4. Present" icon="present">
			<p>Hold up the dish. Pitch it in character. Justify every strange thing.</p>
			<p>Flip once for the client’s reaction and tell what happens.</p>
			<p><b>It is a punchline, not a score.</b></p>
			<p>Loved it? Put it on the Menu.</p>
		</Mini>
		<Mini at={7} title="Uh oh" icon="bubble">
			<p>Something went sideways? Flip one card.</p>
			<p><b>Red:</b> a person problem.<br /><b>Black:</b> a thing problem.</p>
			<p>For example, a red 3: someone disagrees. Loudly.</p>
			<p>A black 2: something spilled.</p>
		</Mini>
		<Mini at={8}>
			<div class="slate">
				<p>Print another.</p>
				<p>Somebody at your table wants one.</p>
			</div>
			<p class="center">Today's Specials</p>
		</Mini>
		<div class="cut-line" aria-hidden="true"><span>cut</span></div>
	</div>
</section>
