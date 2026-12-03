// One-time buys. `needs` says when an upgrade shows, and `effect` says what it does.
// The order matters: a worker or product card offers the first of its upgrades that shows.
import type { UpgradeNumbers } from '../shapes.ts';

export const UPGRADE_NUMBERS = {
	// The key
	'key-clicky': { cost: 60, needs: { taps: 20 }, effect: { kind: 'tap', mult: 2 } },
	'key-monitor': { cost: 2500, needs: { round: 'seed' }, effect: { kind: 'tapShare', add: 0.03 } },
	'key-gloves': { cost: 150_000, needs: { round: 'seriesA', taps: 150 }, effect: { kind: 'tap', mult: 3 } },
	'key-third': { cost: 8_000_000, needs: { round: 'seriesB' }, effect: { kind: 'tapShare', add: 0.04 } },

	// Bugs
	'bug-swatter': { cost: 900, needs: { squashed: 5 }, effect: { kind: 'bounty', mult: 1.5 } },
	'bug-tests': { cost: 250_000, needs: { round: 'seriesA', squashed: 25 }, effect: { kind: 'bugRate', mult: 0.8 } },
	'bug-jar': { cost: 6_000_000, needs: { round: 'seriesB', squashed: 60 }, effect: { kind: 'bounty', mult: 1.5 } },
	'bug-fridays': { cost: 60_000_000, needs: { round: 'seriesC' }, effect: { kind: 'bugRate', mult: 0.8 } },

	// Workers
	'intern-snacks': { cost: 250, needs: { worker: ['intern', 5] }, effect: { kind: 'worker', worker: 'intern', mult: 2 } },
	'intern-badges': { cost: 9000, needs: { round: 'seed', worker: ['intern', 15] }, effect: { kind: 'worker', worker: 'intern', mult: 3 } },
	'intern-mentors': { cost: 2_500_000, needs: { round: 'seriesB', worker: ['intern', 25] }, effect: { kind: 'worker', worker: 'intern', mult: 4 } },
	'dev-coffee': { cost: 14_000, needs: { worker: ['developer', 5] }, effect: { kind: 'worker', worker: 'developer', mult: 2 } },
	'dev-chairs': { cost: 350_000, needs: { round: 'seriesA', worker: ['developer', 15] }, effect: { kind: 'worker', worker: 'developer', mult: 2 } },
	'dev-headphones': { cost: 40_000_000, needs: { round: 'seriesC', worker: ['developer', 25] }, effect: { kind: 'worker', worker: 'developer', mult: 3 } },
	'qa-magnifier': { cost: 400_000, needs: { worker: ['qa', 2] }, effect: { kind: 'worker', worker: 'qa', mult: 2 } },
	'wizard-robes': { cost: 25_000_000, needs: { worker: ['wizard', 5] }, effect: { kind: 'worker', worker: 'wizard', mult: 2 } },
	'wizard-tower': { cost: 150_000_000, needs: { round: 'seriesC', worker: ['wizard', 15] }, effect: { kind: 'worker', worker: 'wizard', mult: 2 } },
	'designer-swatches': { cost: 40_000_000, needs: { worker: ['designer', 4] }, effect: { kind: 'worker', worker: 'designer', mult: 2 } },
	'bot-manners': { cost: 600_000_000, needs: { worker: ['bot', 5] }, effect: { kind: 'worker', worker: 'bot', mult: 2 } },
	'bot-glasses': { cost: 4_000_000_000, needs: { worker: ['bot', 15] }, effect: { kind: 'worker', worker: 'bot', mult: 2 } },

	// Products
	'snoozely-widget': { cost: 180, needs: { product: ['snoozely', 8] }, effect: { kind: 'product', product: 'snoozely', mult: 2 } },
	'snoozely-pro': { cost: 120_000, needs: { round: 'seriesA', product: ['snoozely', 20] }, effect: { kind: 'product', product: 'snoozely', mult: 3 } },
	'snoozely-boards': { cost: 5_000_000, needs: { round: 'seriesB', product: ['snoozely', 35] }, effect: { kind: 'product', product: 'snoozely', mult: 4 } },
	'honkable-air': { cost: 20_000, needs: { product: ['honkable', 8] }, effect: { kind: 'product', product: 'honkable', mult: 2 } },
	'honkable-geese': { cost: 4_000_000, needs: { round: 'seriesB', product: ['honkable', 20] }, effect: { kind: 'product', product: 'honkable', mult: 3 } },
	'quackmind-bath': { cost: 900_000, needs: { product: ['quackmind', 8] }, effect: { kind: 'product', product: 'quackmind', mult: 2 } },
	'quackmind-pond': { cost: 80_000_000, needs: { round: 'seriesC', product: ['quackmind', 20] }, effect: { kind: 'product', product: 'quackmind', mult: 3 } },
	'ghostmeet-chains': { cost: 9_000_000, needs: { product: ['ghostmeet', 8] }, effect: { kind: 'product', product: 'ghostmeet', mult: 2 } },
	'ghostmeet-poltergeist': { cost: 250_000_000, needs: { round: 'seriesC', product: ['ghostmeet', 20] }, effect: { kind: 'product', product: 'ghostmeet', mult: 3 } },
	'sockchain-pairs': { cost: 300_000_000, needs: { product: ['sockchain', 8] }, effect: { kind: 'product', product: 'sockchain', mult: 2 } },
	'cloudherd-dog': { cost: 800_000_000, needs: { product: ['cloudherd', 8] }, effect: { kind: 'product', product: 'cloudherd', mult: 2 } },

	// The whole company
	'all-plant': { cost: 6000, needs: { round: 'seed' }, effect: { kind: 'allCode', mult: 1.2 } },
	'all-logo': { cost: 600_000, needs: { round: 'seriesA' }, effect: { kind: 'allIncome', mult: 1.25 } },
	'all-values': { cost: 12_000_000, needs: { round: 'seriesB' }, effect: { kind: 'allCode', mult: 1.25 } },
	'all-night': { cost: 4_000_000, needs: { round: 'seriesB' }, effect: { kind: 'away', efficiency: 0.8 } },
	'all-jingle': { cost: 400_000_000, needs: { round: 'seriesC' }, effect: { kind: 'allIncome', mult: 1.5 } },
	'all-slide': { cost: 1_200_000_000, needs: { round: 'seriesC' }, effect: { kind: 'allCode', mult: 1.5 } },
} satisfies Record<string, UpgradeNumbers>;
