// The name of each thing in the game, in the order that the screens show it.
// To add a thing, add its id here, then run `npm run check -w merge-conflict`.
// The check lists each file that still needs an entry.

export const ROUND_IDS = ['bootstrapped', 'seed', 'seriesA', 'seriesB', 'seriesC', 'ipo'] as const;
export const WORKER_IDS = ['intern', 'developer', 'qa', 'wizard', 'designer', 'bot'] as const;
export const PRODUCT_IDS = ['snoozely', 'honkable', 'quackmind', 'ghostmeet', 'sockchain', 'cloudherd'] as const;
export const MANAGER_IDS = ['shipper', 'exterminator', 'recruiter', 'typist'] as const;
export const BUG_IDS = ['bug', 'big', 'gold'] as const;
export const GIANT_IDS = ['omnivast', 'gullet', 'panopli', 'mungo', 'brightsludge', 'ferretly', 'beigeHeron', 'toast', 'dave'] as const;
export const PERSON_IDS = ['boss', 'pip', 'gus', 'mara', 'bot', 'noor', 'bix', 'priya', 'otto', 'mudge', 'juno', 'rhonda', 'mum', 'kettle'] as const;

export type RoundId = (typeof ROUND_IDS)[number];
/** Each round that you play in. The IPO ends the company, so it has no computer. */
export type PlayedRoundId = Exclude<RoundId, 'ipo'>;
export type WorkerId = (typeof WORKER_IDS)[number];
export type ProductId = (typeof PRODUCT_IDS)[number];
export type ManagerId = (typeof MANAGER_IDS)[number];
export type BugKindId = (typeof BUG_IDS)[number];
export type GiantId = (typeof GIANT_IDS)[number];
export type CastId = (typeof PERSON_IDS)[number];
