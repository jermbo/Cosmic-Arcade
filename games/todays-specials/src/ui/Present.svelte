<script lang="ts">
	// The pitch and the client's reaction.
	import type { Session } from '../core/session.ts';
	import { flipReaction, isSolo, noteReaction, redoReaction, toNaming } from '../core/session.ts';
	import { reactionOf } from '../core/tables.ts';
	import { app } from './app.svelte.ts';
	import { spark } from './cards.svelte.ts';
	import Dishware from './Dishware.svelte';
	import Flipper from './Flipper.svelte';
	import Next from './Next.svelte';
	import PlayingCard from './PlayingCard.svelte';

	let { s }: { s: Session } = $props();
	const client = $derived(s.job.notes.client || 'your client');

	const pitched = () => {
		const card = spark();
		app.updateSession((x) => flipReaction(x, card));
	};
</script>

<div class="body">
	<h2>Sell it</h2>
	{#if !s.reaction}
		<p>{isSolo(s) ? 'Hold up the dish and pitch it' : 'Hold up the dish and pitch it together'} to {client}, in character. Justify every strange thing on the plate.</p>
	{/if}
	<!-- The reaction lands before the dish, where everyone can see it at once. -->
	<div class="split">
		{#if s.reaction}
			<article class="encounter">
				<div class="card-slot">
					<PlayingCard card={s.reaction} />
					<Flipper label="Flip again" className="btn small" onCard={(c) => app.updateSession((x) => redoReaction(x, c))} />
				</div>
				<div class="encounter-text">
					<p class="big-text">{reactionOf(s.reaction)}</p>
					<label for="after">What happened next?</label>
					<textarea id="after" rows={3} maxlength={280} placeholder="Optional. Tell it first, then write it down." value={s.reactionNote} oninput={(e) => app.updateSession((x) => noteReaction(x, e.currentTarget.value))}></textarea>
				</div>
			</article>
		{/if}
		<Dishware {s} unveil />
	</div>
</div>
<footer class="foot">
	{#if s.reaction}
		<Next onClick={() => app.updateSession(toNaming)}>Name the dish →</Next>
	{:else if app.data.settings.ownDeck}
		<Flipper label="Flip the client's reaction" className="btn primary big" onCard={(c) => app.updateSession((x) => flipReaction(x, c))} />
	{:else}
		<!-- The pitch comes first: the reaction waits until the crew says it is done. -->
		<Next onClick={pitched}>{isSolo(s) ? "That's my pitch →" : "That's our pitch →"}</Next>
	{/if}
</footer>
