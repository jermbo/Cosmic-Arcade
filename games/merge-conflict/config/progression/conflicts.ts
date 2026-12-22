// What each side of each merge conflict does. How often conflicts come is in pace.ts.
import type { ConflictNumbers } from '../shapes.ts';

export const CONFLICT_NUMBERS = {
	tabs: {
		round: 'seed',
		needs: ['intern', 'developer'],
		mine: { buff: { seconds: 30, code: 2 } },
		theirs: { buff: { seconds: 30, tap: 5 } },
	},
	variable: {
		round: 'seed',
		needs: ['intern', 'developer'],
		mine: { codeSeconds: 45 },
		theirs: { buff: { seconds: 40, income: 1.6 } },
	},
	plant: {
		round: 'seed',
		needs: ['intern', 'developer'],
		mine: { buff: { seconds: 40, code: 1.5 }, show: 'party' },
		theirs: { cashSeconds: 60 },
	},
	thermostat: {
		round: 'seed',
		needs: ['intern', 'developer'],
		mine: { buff: { seconds: 35, code: 2 }, show: 'cold' },
		theirs: { buff: { seconds: 60, bugRate: 0 } },
	},
	friday: {
		round: 'seriesA',
		needs: ['developer', 'qa'],
		mine: { buff: { seconds: 45, income: 2 }, spawnBugs: 4 },
		theirs: { clearBugs: true },
	},
	music: {
		round: 'seriesA',
		needs: ['developer', 'qa'],
		mine: { buff: { seconds: 45, code: 1.8 } },
		theirs: { buff: { seconds: 45, bounty: 4 }, spawnBugs: 2 },
	},
	fridge: {
		round: 'seriesA',
		needs: ['intern', 'qa'],
		mine: { goldBug: true },
		theirs: { buff: { seconds: 40, income: 1.7 } },
	},
	comments: {
		round: 'seriesB',
		needs: ['intern', 'wizard'],
		mine: { buff: { seconds: 30, code: 2 } },
		theirs: { cashSeconds: 75, show: 'party' },
	},
	darkmode: {
		round: 'seriesB',
		needs: ['designer', 'wizard'],
		mine: { buff: { seconds: 30, income: 2 }, show: 'party' },
		theirs: { buff: { seconds: 35, code: 2.2 }, show: 'dark' },
	},
	pixels: {
		round: 'seriesB',
		needs: ['developer', 'designer'],
		mine: { buff: { seconds: 45, income: 1.8 } },
		theirs: { codeSeconds: 60, show: 'tilt' },
	},
	hats: {
		round: 'seriesB',
		needs: ['qa', 'wizard'],
		mine: { buff: { seconds: 60, bounty: 3 }, show: 'hats', spawnBugs: 2 },
		theirs: { buff: { seconds: 45, code: 1.8 } },
	},
	standup: {
		round: 'seriesB',
		needs: ['developer', 'designer'],
		mine: { buff: { seconds: 45, code: 1.7 } },
		theirs: { buff: { seconds: 45, income: 1.7 }, show: 'party' },
	},
	rewrite: {
		round: 'seriesC',
		needs: ['wizard', 'bot'],
		mine: { codeSeconds: 90, spawnBugs: 4 },
		theirs: { buff: { seconds: 40, income: 2 } },
	},
	please: {
		round: 'seriesC',
		needs: ['qa', 'bot'],
		mine: { buff: { seconds: 40, code: 2 } },
		theirs: { buff: { seconds: 45, bounty: 3 }, show: 'ducks' },
	},
	shrink: {
		round: 'seriesC',
		needs: ['designer', 'bot'],
		mine: { buff: { seconds: 40, income: 2 } },
		theirs: { buff: { seconds: 40, code: 2 }, show: 'tiny' },
	},
} satisfies Record<string, ConflictNumbers>;
