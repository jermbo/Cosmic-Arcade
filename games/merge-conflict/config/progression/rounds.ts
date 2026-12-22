// The funding rounds, in order. This is the main file for pace: each round is a list of goals.
// After each IPO the "earned" goals and the cash grow by IPO.goalGrowth (pace.ts).
import type { RoundId } from '../ids.ts';
import type { RoundNumbers } from '../shapes.ts';

export const ROUND_NUMBERS: Record<RoundId, RoundNumbers> = {
	bootstrapped: { targetMinute: 0, cash: 0, goals: [] },
	seed: {
		targetMinute: 3,
		cash: 2000,
		goals: [
			{ kind: 'earned', amount: 18_000 },
			{ kind: 'feature', product: 'snoozely', level: 30 },
			{ kind: 'team', count: 30 },
		],
	},
	seriesA: {
		targetMinute: 8.5,
		cash: 60_000,
		goals: [
			{ kind: 'earned', amount: 1_200_000 },
			{ kind: 'team', count: 95 },
			{ kind: 'feature', product: 'honkable', level: 35 },
		],
	},
	seriesB: {
		targetMinute: 19,
		cash: 600_000,
		goals: [
			{ kind: 'earned', amount: 22_000_000 },
			{ kind: 'team', count: 140 },
			{ kind: 'squashed', count: 60 },
		],
	},
	seriesC: {
		targetMinute: 34,
		cash: 20_000_000,
		goals: [
			{ kind: 'earned', amount: 280_000_000 },
			{ kind: 'team', count: 200 },
			{ kind: 'features', count: 235 },
		],
	},
	ipo: {
		targetMinute: 57,
		cash: 0,
		goals: [
			{ kind: 'earned', amount: 600_000_000_000 },
			{ kind: 'products', count: 6 },
			{ kind: 'team', count: 450 },
		],
	},
};
