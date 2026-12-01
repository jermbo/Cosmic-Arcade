// The words of each manager.
import type { ManagerId } from '../ids.ts';
import type { ManagerWords } from '../shapes.ts';

export const MANAGER_WORDS: Record<ManagerId, ManagerWords> = {
	shipper: {
		title: 'Product Lead',
		chore: 'Ships features',
		blurb: 'Spends spare code on features. Saves up when a launch is waiting.',
	},
	exterminator: {
		title: 'Bug Inspector',
		chore: 'Squashes bugs',
		blurb: 'Squashes a bug every few seconds and collects the whole bounty.',
	},
	recruiter: {
		title: 'People Lead',
		chore: 'Hires cheap people',
		blurb: 'Hires anyone who costs less than {percent}% of your cash. Brings cake.',
	},
	typist: {
		title: 'Office Manager',
		chore: 'Types for you',
		blurb: 'Taps the key {taps} times a second. Has never missed a standup.',
	},
};
