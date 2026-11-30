/** The job card: the crew's anchor for the whole session. */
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

export function JobCard({ job }: { job: Job }) {
	return (
		<dl className="jobcard">
			{JOB_KEYS.map((key) => {
				const card = job.cards[key];
				if (!card) return null;
				const note = key === 'urgency' ? '' : job.notes[key];
				return (
					<div key={key}>
						<dt>{key}</dt>
						<dd>
							{note && <strong>{note.charAt(0).toUpperCase() + note.slice(1)}. </strong>}
							{jobText(key, card)}
						</dd>
					</div>
				);
			})}
		</dl>
	);
}
