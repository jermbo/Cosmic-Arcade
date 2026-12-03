// The words of each funding round.
import type { RoundId } from '../ids.ts';
import type { RoundWords } from '../shapes.ts';

export const ROUND_WORDS: Record<RoundId, RoundWords> = {
	bootstrapped: {
		name: 'Bootstrapped',
		pitch: 'A garage, one computer and a dream you cannot explain at dinner.',
		alsoOpens: [],
	},
	seed: {
		name: 'Seed',
		pitch: 'Rhonda likes your garage. She likes that it has a door.',
		alsoOpens: ['A computer with four whole colours'],
	},
	seriesA: {
		name: 'Series A',
		pitch: 'You said "platform" nine times. The room wept.',
		alsoOpens: ['A computer with window shadows'],
	},
	seriesB: {
		name: 'Series B',
		pitch: 'Your slide with the arrow going up has been called "visionary".',
		alsoOpens: ['A glossy computer'],
	},
	seriesC: {
		name: 'Series C',
		pitch: 'Investors now finish your sentences. Usually wrong.',
		alsoOpens: ['A very thin computer'],
	},
	ipo: {
		name: 'IPO',
		pitch: 'Ring the bell. Go public. Pretend you read the paperwork.',
		alsoOpens: ['A bigger company with a permanent bonus', 'Your rank on the Big Tech List'],
	},
};
