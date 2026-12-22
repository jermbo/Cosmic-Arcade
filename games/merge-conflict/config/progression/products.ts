// The products. Code launches a product and ships its features. Each feature earns money each second.
// A product doubles its income at the feature counts in MILESTONES (pace.ts).
import type { ProductId } from '../ids.ts';
import type { ProductNumbers } from '../shapes.ts';

export const PRODUCT_NUMBERS: Record<ProductId, ProductNumbers> = {
	snoozely: {
		unlock: 'bootstrapped',
		launchCode: 12,
		featureCode: 8,
		featureGrowth: 1.13,
		income: 0.45,
		job: { kind: 'steady' },
	},
	honkable: {
		unlock: 'seed',
		launchCode: 6000,
		featureCode: 300,
		featureGrowth: 1.13,
		income: 6,
		job: { kind: 'invoice', everySeconds: 20, bonus: 1.35 },
	},
	quackmind: {
		unlock: 'seriesA',
		launchCode: 250_000,
		featureCode: 8000,
		featureGrowth: 1.13,
		income: 60,
		job: { kind: 'antibug', rateCut: 0.012, bountyBoost: 0.02, maxRateCut: 0.45 },
	},
	ghostmeet: {
		unlock: 'seriesB',
		launchCode: 1_500_000,
		featureCode: 60_000,
		featureGrowth: 1.13,
		income: 450,
		job: { kind: 'codeBoost', perLevel: 0.02 },
	},
	sockchain: {
		unlock: 'seriesC',
		launchCode: 12_000_000,
		featureCode: 800_000,
		featureGrowth: 1.13,
		income: 6000,
		job: { kind: 'volatile', low: 0.4, high: 2.2, period: 70 },
	},
	cloudherd: {
		unlock: 'seriesC',
		launchCode: 35_000_000,
		featureCode: 2_500_000,
		featureGrowth: 1.13,
		income: 20_000,
		job: { kind: 'halo', perLevel: 0.025 },
	},
};
