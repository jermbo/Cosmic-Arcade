import type { Bonus, BugKindId, ManagerId, ProductId, WorkerId } from '#catalog';

/** A bonus that runs now, with the name that the screen shows. */
export type Buff = Bonus & { label: string };

export interface ProductState {
	/** Features shipped. 0 means not launched. */
	level: number;
	/** Seconds since the last invoice. */
	timer: number;
}

export interface Bug {
	id: number;
	kind: BugKindId;
	hitsLeft: number;
	/** Where it crawls in the office, from 0 to 1. */
	x: number;
	y: number;
	age: number;
}

export interface Mail {
	beat: string;
	read: boolean;
}

export interface RunStats {
	taps: number;
	squashed: number;
	bestCombo: number;
	conflicts: number;
	features: number;
	codeWritten: number;
}

/** Everything about one company. It is plain data, so it saves as JSON. */
export interface GameState {
	version: number;
	company: string;
	/** How many times this company went public. */
	ipos: number;
	/** Shares from earlier IPOs. They are the permanent bonus. */
	shares: number;
	round: number;
	money: number;
	code: number;
	/** Money earned since the last IPO. */
	earned: number;
	/** Seconds since the last IPO, away time included. */
	elapsed: number;
	workers: Record<WorkerId, number>;
	products: Record<ProductId, ProductState>;
	upgrades: string[];
	/** A hired manager is in this list. `true` means that the switch is on. */
	managers: Partial<Record<ManagerId, boolean>>;
	/** Work that managers and testers have saved up, in whole jobs. */
	chores: { ship: number; hire: number; squash: number; test: number; fix: number; type: number };
	bugs: Bug[];
	nextBugIn: number;
	nextBugId: number;
	combo: { count: number; timeLeft: number };
	/** The flow bar, from 0 to 1. */
	flow: number;
	conflict: { id: string; timeLeft: number } | null;
	nextConflictIn: number;
	recentConflicts: string[];
	buffs: Buff[];
	/** The state of the random number maker. */
	seed: number;
	stats: RunStats;
	/** Story beats that happened. */
	seen: string[];
	inbox: Mail[];
	/** The tutorial step. -1 means that it is over. */
	tutorial: number;
}

/** Who did a thing: the player, or someone on the team. */
export type Actor = 'you' | 'team';

export type GameEvent =
	| { type: 'tapped'; amount: number; by: Actor }
	| { type: 'hired'; worker: WorkerId; count: number; by: Actor }
	| { type: 'workerMilestone'; worker: WorkerId; count: number }
	| { type: 'launched'; product: ProductId }
	| { type: 'shipped'; product: ProductId; level: number; by: Actor }
	| { type: 'productMilestone'; product: ProductId; level: number }
	| { type: 'bought'; upgrade: string }
	| { type: 'managerHired'; manager: ManagerId }
	| { type: 'bugSpawned'; bug: Bug }
	| { type: 'bugHit'; bug: Bug }
	| { type: 'bugSquashed'; bug: Bug; bounty: number; combo: number; by: Actor }
	| { type: 'bugFled'; bug: Bug }
	| { type: 'invoiced'; product: ProductId; amount: number }
	| { type: 'conflictStarted'; id: string }
	| { type: 'conflictSettled'; id: string; side: 'mine' | 'theirs' | 'none' }
	| { type: 'raised'; round: number; cash: number };
