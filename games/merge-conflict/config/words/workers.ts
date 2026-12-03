// The words of each kind of worker.
import type { WorkerId } from '../ids.ts';
import type { WorkerWords } from '../shapes.ts';

export const WORKER_WORDS: Record<WorkerId, WorkerWords> = {
	intern: {
		name: 'Intern',
		plural: 'Interns',
		blurb: 'Writes code. Asks if semicolons are optional. Writes more code.',
	},
	developer: {
		name: 'Developer',
		plural: 'Developers',
		blurb: 'It works on their machine. They ship the machine. Fixes a stray bug for a quarter of the bounty.',
	},
	qa: {
		name: 'QA Tester',
		plural: 'QA Testers',
		blurb: 'Squashes bugs for half the bounty. Names the ones they like.',
	},
	wizard: {
		name: 'Senior Wizard',
		plural: 'Senior Wizards',
		blurb: 'Deletes 400 lines. Everything gets faster. Will not explain.',
	},
	designer: {
		name: 'Designer',
		plural: 'Designers',
		blurb: 'Moves things two pixels. Customers pay more. Nobody knows why.',
	},
	bot: {
		name: 'Code Bot',
		plural: 'Code Bots',
		blurb: 'Very fast, very polite, confidently wrong. Brings extra bugs.',
	},
};
