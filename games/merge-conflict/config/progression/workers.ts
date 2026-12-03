// The people you can hire. A price grows with each hire: baseCost, then baseCost × costGrowth, and so on.
// Each kind also doubles its work at the counts in MILESTONES (pace.ts).
import type { WorkerId } from '../ids.ts';
import type { WorkerNumbers } from '../shapes.ts';

export const WORKER_NUMBERS: Record<WorkerId, WorkerNumbers> = {
	intern: { unlock: 'bootstrapped', baseCost: 10, costGrowth: 1.15, code: 0.6 },
	developer: { unlock: 'seed', baseCost: 220, costGrowth: 1.15, code: 5, fixes: 0.004 },
	qa: { unlock: 'seriesA', baseCost: 1200, costGrowth: 1.4, squash: 0.05 },
	wizard: { unlock: 'seriesB', baseCost: 1_500_000, costGrowth: 1.15, code: 400 },
	designer: { unlock: 'seriesB', baseCost: 2_000_000, costGrowth: 1.3, incomeBonus: 0.04 },
	bot: { unlock: 'seriesC', baseCost: 250_000_000, costGrowth: 1.16, code: 12_000, bugPressure: 0.03 },
};
