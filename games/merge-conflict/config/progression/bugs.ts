// The kinds of bug. When bugs come, and how often, is in pace.ts.
import type { BugKindId } from '../ids.ts';
import type { BugNumbers } from '../shapes.ts';

export const BUG_NUMBERS: Record<BugKindId, BugNumbers> = {
	bug: { hits: 1, penalty: 0.06, bountySeconds: 2, minBounty: 3, weight: 82 },
	big: { hits: 3, penalty: 0.15, bountySeconds: 7, minBounty: 15, weight: 12 },
	gold: { hits: 1, penalty: 0, bountySeconds: 25, minBounty: 40, weight: 6, fleesAfter: 11 },
};
