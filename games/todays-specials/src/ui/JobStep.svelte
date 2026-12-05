<script lang="ts" module>
	import type { Card } from '../core/deck.ts';
	import type { JobKey } from '../core/session.ts';
	import { clientName, placeName } from '../core/tables.ts';

	const JOB_TITLE: Record<JobKey, string> = { client: "Who's hiring?", event: "What's the occasion?", location: 'Where are you?', urgency: 'How much time?' };
	const NOTE_HINT = { client: 'Give the client a name', event: 'The occasion, in your words', location: 'Give the place a name' };

	/** The job lines that take a name, and the table that gives one. */
	const NAMERS: Partial<Record<JobKey, (card: Card) => string>> = { client: clientName, location: placeName };
</script>

<script lang="ts">
	// The four job cards are dealt by themselves, one after another.
	import { untrack } from 'svelte';
	import type { Session as SessionData } from '../core/session.ts';
	import { JOB_KEYS, flipJob, nextJobKey, noteJob, redoJob, startExplore } from '../core/session.ts';
	import { app } from './app.svelte.ts';
	import { autoFlip, spark } from './cards.svelte.ts';
	import Flipper from './Flipper.svelte';
	import { jobText } from './JobCard.svelte';
	import Next from './Next.svelte';
	import PlayingCard from './PlayingCard.svelte';

	let { s }: { s: SessionData } = $props();
	const next = $derived(nextJobKey(s));
	const shown = $derived(JOB_KEYS.filter((k) => s.job.cards[k]));

	// A new client or place arrives with a name, ready to keep or change.
	const deal = (card: Card) => {
		const key = next!;
		const noted = s.job.notes[key as keyof typeof NOTE_HINT];
		app.updateSession((x) => flipJob(x, card));
		const namer = NAMERS[key];
		if (!namer || key === 'urgency' || noted) return;
		const name = namer(spark());
		app.updateSession((x) => noteJob(x, key, name));
	};
	autoFlip(
		() => next && `job:${next}`,
		deal,
		() => (shown.length ? 750 : 250),
	);

	/** Keeps the newest ticket in view. Like the old page, it looks again whenever the data changes. */
	const keepInView = (el: HTMLElement) => {
		void app.data;
		untrack(() => {
			if (shown.length) el.scrollIntoView({ block: 'end' });
		});
	};
</script>

<div class="body">
	<p>The diner has landed. Order tickets are on the rail. Flip any card again, or change a name.</p>
	<div class="rail">{#each shown as key (key)}{@const card = s.job.cards[key]!}<article class="ticket">
				<div class="card-slot">
					<PlayingCard {card} small />
					<Flipper label="Flip again" describe={`Flip another card for: ${JOB_TITLE[key]}`} className="btn small" onCard={(c) => app.updateSession((x) => redoJob(x, key, c))} />
				</div>
				<div>
					<h2>{JOB_TITLE[key]}</h2>
					<p>{jobText(key, card)}</p>
				</div>
				{#if key !== 'urgency'}
					{@const namer = NAMERS[key]}
					<div class="namer">
						<input aria-label={NOTE_HINT[key]} placeholder={`${NOTE_HINT[key]} (optional)`} value={s.job.notes[key]} maxlength={60} oninput={(e) => app.updateSession((x) => noteJob(x, key, e.currentTarget.value))} />
						{#if namer}
							<Flipper reveal label="Flip name" className="btn small" onCard={(c) => app.updateSession((x) => noteJob(x, key, namer(c)))} />
						{/if}
					</div>
				{/if}
			</article>{/each}</div>
	{#key shown.length}
		<div {@attach keepInView}></div>
	{/key}
</div>
<footer class="foot">
	{#if !next}
		<Next onClick={() => app.updateSession(startExplore)}>Step outside and explore →</Next>
	{:else if app.data.settings.ownDeck}
		<Flipper label={`Flip: ${JOB_TITLE[next]}`} className="btn primary big" onCard={deal} />
	{:else}
		<p class="dealing" role="status">Dealing the job…</p>
	{/if}
</footer>
