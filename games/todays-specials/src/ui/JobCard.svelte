<script lang="ts" module>
	import type { Card } from '../core/deck.ts';
	import type { Job, JobKey } from '../core/session.ts';
	import { JOB_KEYS } from '../core/session.ts';
	import { clientOf, eventOf, locationOf, urgencyFlips } from '../core/tables.ts';

	export function jobText(key: JobKey, card: Card) {
		if (key === 'client') return clientOf(card);
		if (key === 'event') return eventOf(card);
		if (key === 'location') return locationOf(card);
		return `${urgencyFlips(card)} exploration flips.`;
	}
</script>

<script lang="ts">
	// The job card: the crew's anchor for the whole session.
	let { job }: { job: Job } = $props();
</script>

<dl class="jobcard">
	{#each JOB_KEYS as key (key)}
		{@const card = job.cards[key]}
		{#if card}
			{@const note = key === 'urgency' ? '' : job.notes[key]}
			<div>
				<dt>{key}</dt>
				<dd>{#if note}<strong>{`${note.charAt(0).toUpperCase() + note.slice(1)}. `}</strong>{/if}{jobText(key, card)}</dd>
			</div>
		{/if}
	{/each}
</dl>
