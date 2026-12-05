<script lang="ts" module>
	import type { Session as SessionData } from '../core/session.ts';
	import { locationOf } from '../core/tables.ts';

	/** The place on the job card: the name the crew gave it, or the card's first words. */
	function placeCaption(s: SessionData) {
		const name = s.job.notes.location.trim();
		if (name) return `${name.charAt(0).toUpperCase()}${name.slice(1)}.`;
		return `${locationOf(s.job.cards.location!).split('.')[0]}.`;
	}
</script>

<script lang="ts">
	// One card at a time: see what is there, then say whether you got something to cook.
	import type { Card } from '../core/deck.ts';
	import { exploreLeft, exploreTotal, finishExplore, flipExplore, leaveIt, redoExplore, takeIngredient } from '../core/session.ts';
	import { encounterOf, ingredientName } from '../core/tables.ts';
	import { app } from './app.svelte.ts';
	import Bag from './Bag.svelte';
	import { autoFlip, spark } from './cards.svelte.ts';
	import Flipper from './Flipper.svelte';
	import Landing from './Landing.svelte';
	import Next from './Next.svelte';
	import PlayingCard from './PlayingCard.svelte';
	import Tally from './Tally.svelte';

	let { s }: { s: SessionData } = $props();
	const left = $derived(exploreLeft(s));
	const current = $derived(s.explore.current);
	const found = $derived(s.explore.found);
	const used = $derived(s.explore.used);
	const met = $derived(current && encounterOf(current));
	// Naming what you got: open only for the card on show. A name is ready before anyone asks.
	let taking = $state(false);
	let idea = $state.raw<{ name: string; card: Card } | null>(null);
	const suggest = (card: Card) => (idea = { card, name: ingredientName(card) });
	const take = () => {
		// Coming back from the card keeps the name that was there.
		if (!idea) suggest(spark());
		taking = true;
	};
	const answer = (change: (x: SessionData) => SessionData) => {
		taking = false;
		idea = null;
		app.updateSession(change);
	};
	const keep = () => answer((x) => takeIngredient(x, idea?.name ?? ''));

	// The first flip waits for the crew to take in the place. After that, cards follow answers.
	let looking = $state(false);
	const waiting = $derived(!current && left > 0);
	const begun = $derived(used > 0 || looking);
	const own = $derived(app.data.settings.ownDeck);
	autoFlip(
		() => (waiting && begun ? `explore:${used}` : null),
		(card) => app.updateSession((x) => flipExplore(x, card)),
	);
</script>

<div class="body">
	<div class="status">
		<Tally total={exploreTotal(s)} {used} />
		<p><strong>{left}</strong> {left === 1 ? 'flip' : 'flips'} left{#if used > 0}<small>{found.length} in the bag</small>{/if}</p>
	</div>
	{#if current && met && !taking}
		{#key used}
			<article class="encounter">
				<div class="card-slot">
					<PlayingCard card={current} />
					<Flipper
						label="Flip again"
						className="btn small"
						onCard={(card) => {
							// A new card, so a new idea for what it gave.
							idea = null;
							app.updateSession((x) => redoExplore(x, card));
						}}
					/>
				</div>
				<div class="encounter-text">
					<p class="kicker">{met.kind} · {met.mood}</p>
					<p class="big-text">{met.scene}</p>
					<p class="twist">{met.twist}</p>
				</div>
			</article>
		{/key}
	{/if}
	{#if current && met && taking && idea}
		<form
			class="take"
			onsubmit={(event) => {
				event.preventDefault();
				keep();
			}}
		>
			<p class="ask">{met.ask}</p>
			<label for="got">You got</label>
			<!-- The card that gave the name, until the crew writes their own. -->
			{#if idea.name === ingredientName(idea.card)}
				<PlayingCard card={idea.card} small />
			{/if}
			<div class="namer">
				<input
					id="got"
					value={idea.name}
					maxlength={40}
					placeholder="Name it, or leave it blank"
					oninput={(event) => {
						if (idea) idea = { ...idea, name: event.currentTarget.value };
					}}
				/>
				<Flipper label="Flip again" className="btn small" onCard={suggest} />
			</div>
			<p class="hint">Keep it, flip again or write your own.</p>
		</form>
	{/if}
	{#if !current && used === 0}
		<Landing rank={s.job.cards.location!.rank} sign={app.data.restaurant.name} caption={placeCaption(s)} />
		<p class="hint">Step out of the diner. Everything you meet lives here. Each flip is one situation.</p>
	{/if}
	{#if !current && used > 0 && (left === 0 || own)}
		<section class="bag-view">
			<h2>In your bag</h2>
			<Bag {found} />
			<p class="hint">{left ? 'Flip when you are ready for what comes next.' : 'That was the last flip.'}</p>
		</section>
	{/if}
</div>
<footer class={current ? 'foot choice' : 'foot'}>
	{#if current && met && !taking}
		<!-- The question sits with its two answers, always in view. -->
		{#key used}
			<p class="ask">{met.ask}</p>
		{/key}
		<Next onClick={take}>Got an ingredient</Next>
		<Next className="btn big" onClick={() => answer(leaveIt)}>Nothing here</Next>
	{/if}
	{#if current && taking}
		<Next onClick={keep}>Put it in the bag</Next>
		<button type="button" class="btn big" onclick={() => (taking = false)}>Back to the card</button>
	{/if}
	{#if waiting && own}
		<Flipper label={used ? 'Flip the next card' : 'Flip a card'} className="btn primary big" onCard={(card) => app.updateSession((x) => flipExplore(x, card))} />
	{/if}
	{#if waiting && !own && !begun}
		<Next onClick={() => (looking = true)}>Look around →</Next>
	{/if}
	{#if waiting && !own && begun}
		<p class="dealing" role="status">Dealing the next card…</p>
	{/if}
	{#if !current && left === 0}
		<Next onClick={() => app.updateSession(finishExplore)}>Back to the kitchen →</Next>
	{/if}
</footer>
