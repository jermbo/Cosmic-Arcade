// The managers. Each does one chore by itself. Their speed and budget are in pace.ts.
import type { ManagerId } from '../ids.ts';
import type { ManagerNumbers } from '../shapes.ts';

export const MANAGER_NUMBERS: Record<ManagerId, ManagerNumbers> = {
	shipper: { unlock: 'seriesA', cost: 90_000 },
	exterminator: { unlock: 'seriesB', cost: 1_500_000 },
	recruiter: { unlock: 'seriesB', cost: 3_000_000 },
	typist: { unlock: 'seriesC', cost: 120_000_000 },
};
