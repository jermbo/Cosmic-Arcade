// What each config file can say. The type checker reads this file.
// Edit it only to give the game a new kind of thing, such as a new product job.
import type { CastId, ManagerId, ProductId, RoundId, WorkerId } from './ids.ts';

// Workers

export interface WorkerNumbers {
	/** The funding round that opens this hire. */
	unlock: RoundId;
	baseCost: number;
	/** Each hire costs this many times the one before. More than 1. */
	costGrowth: number;
	/** Lines of code each second, for one person. */
	code?: number;
	/** Bugs squashed each second, for one person. */
	squash?: number;
	/** Bugs fixed each second, for one person, on the side. Milestones and upgrades do not raise it. */
	fixes?: number;
	/** Extra income for each person, as a part: 0.04 is +4%. */
	incomeBonus?: number;
	/** Extra bugs for each person, as a part of the normal bug rate. */
	bugPressure?: number;
}

export interface WorkerWords {
	name: string;
	plural: string;
	blurb: string;
}

// Products

/** The one rule that makes a product different. The rules are in src/game/jobs.ts. */
export type ProductJob =
	| { kind: 'steady' }
	/** Pays its income in one lump on a timer. The lump is worth `bonus` times the normal income. */
	| { kind: 'invoice'; everySeconds: number; bonus: number }
	/** Fewer bugs and richer bounties, for each feature. The cut in bugs has a limit. */
	| { kind: 'antibug'; rateCut: number; bountyBoost: number; maxRateCut: number }
	/** The team writes more code, for each feature. */
	| { kind: 'codeBoost'; perLevel: number }
	/** Income swings between `low` and `high` times normal over `period` seconds. */
	| { kind: 'volatile'; low: number; high: number; period: number }
	/** Each other product earns more, for each feature. */
	| { kind: 'halo'; perLevel: number };

export interface ProductNumbers {
	unlock: RoundId;
	/** Lines of code to launch. */
	launchCode: number;
	/** Code for the second feature. Each later one costs `featureGrowth` times more. */
	featureCode: number;
	/** More than 1. */
	featureGrowth: number;
	/** Money each second, for each feature. */
	income: number;
	job: ProductJob;
}

export interface ProductWords {
	name: string;
	tagline: string;
	jobName: string;
	/** `{seconds}` becomes the timer of an invoice job. */
	jobText: string;
	/** Short lines that show when a feature ships. */
	features: string[];
	reviews: string[];
}

// Upgrades

export type UpgradeEffect =
	| { kind: 'worker'; worker: WorkerId; mult: number }
	| { kind: 'product'; product: ProductId; mult: number }
	| { kind: 'tap'; mult: number }
	/** Each tap also gets this part of the team's code per second. */
	| { kind: 'tapShare'; add: number }
	| { kind: 'bounty'; mult: number }
	/** 0.8 means 20% fewer bugs. */
	| { kind: 'bugRate'; mult: number }
	| { kind: 'allCode'; mult: number }
	| { kind: 'allIncome'; mult: number }
	/** Away time pays this part of the normal rate. */
	| { kind: 'away'; efficiency: number };

export interface UpgradeNumbers {
	cost: number;
	/** The upgrade shows when each of these is met. */
	needs: { round?: RoundId; worker?: [WorkerId, number]; product?: [ProductId, number]; squashed?: number; taps?: number };
	effect: UpgradeEffect;
}

export interface UpgradeWords {
	name: string;
	/** `{mult}` and `{percent}` become the numbers of the effect. */
	blurb: string;
}

// Managers

export interface ManagerNumbers {
	unlock: RoundId;
	cost: number;
}

export interface ManagerWords {
	title: string;
	chore: string;
	/** `{percent}` is the hiring budget, and `{taps}` is the typing speed. */
	blurb: string;
}

// Funding rounds

export type Goal =
	/** Money earned in this company. */
	| { kind: 'earned'; amount: number }
	/** People on the team. */
	| { kind: 'team'; count: number }
	/** Features of one product. */
	| { kind: 'feature'; product: ProductId; level: number }
	/** Products that are live. */
	| { kind: 'products'; count: number }
	| { kind: 'squashed'; count: number }
	/** Features of all products together. */
	| { kind: 'features'; count: number };

export interface RoundNumbers {
	/** The minute when this round should come. Only `npm run sim -- --calibrate` reads it. */
	targetMinute: number;
	/** What you need to claim this round. */
	goals: Goal[];
	/** Money from the investors. */
	cash: number;
}

export interface RoundWords {
	name: string;
	pitch: string;
	/** Lines for the unlock list, after the workers, products and managers that open by themselves. */
	alsoOpens: string[];
}

// Bugs

export interface BugNumbers {
	/** Taps to squash it. */
	hits: number;
	/** How much one live bug slows income, as a part. */
	penalty: number;
	/** The bounty, as seconds of income. */
	bountySeconds: number;
	minBounty: number;
	/** A larger number shows up more often. */
	weight: number;
	/** The bug leaves after this many seconds. */
	fleesAfter?: number;
}

export interface BugWords {
	name: string;
}

// Merge conflicts

/** A silly change to the office after a conflict. The office draws each one. */
export type SideShow = 'party' | 'ducks' | 'dark' | 'hats' | 'tiny' | 'cold' | 'tilt';

export interface Bonus {
	seconds: number;
	/** Each is "this many times". `bugRate: 0` stops new bugs. */
	code?: number;
	income?: number;
	tap?: number;
	bugRate?: number;
	bounty?: number;
}

/** What one side of a conflict does. */
export interface ChoiceNumbers {
	buff?: Bonus;
	/** Money now, as seconds of income. */
	cashSeconds?: number;
	/** Code now, as seconds of code. */
	codeSeconds?: number;
	spawnBugs?: number;
	clearBugs?: boolean;
	goldBug?: boolean;
	show?: SideShow;
}

export interface ConflictNumbers {
	/** The first round where this clash can happen. */
	round: RoundId;
	/** These people must be on the team. */
	needs?: WorkerId[];
	mine: ChoiceNumbers;
	theirs: ChoiceNumbers;
}

export interface ChoiceWords {
	/** The line of code or text that this side wants. */
	line: string;
	/**
	 * What the player reads on the button. `{seconds}`, `{code}`, `{income}`, `{tap}`, `{bounty}`,
	 * `{cashSeconds}` and `{codeSeconds}` become the numbers of this side.
	 */
	promise: string;
	/** The name of the bonus while it runs. Needed when the side has a `buff`. */
	bonusName?: string;
	/** What the chat says after the pick. */
	after: { from: CastId; text: string };
}

export interface ConflictWords {
	/** The person of "Keep mine". */
	a: CastId;
	/** The person of "Keep theirs". */
	b: CastId;
	file: string;
	mine: ChoiceWords;
	theirs: ChoiceWords;
}

// Story

export type Trigger =
	| { on: 'start' }
	| { on: 'round'; round: RoundId }
	| { on: 'hire'; worker: WorkerId; count: number }
	| { on: 'launch'; product: ProductId }
	| { on: 'level'; product: ProductId; level: number }
	| { on: 'manager'; manager: ManagerId }
	| { on: 'firstBug' }
	| { on: 'squashed'; count: number }
	| { on: 'earned'; amount: number }
	| { on: 'crowdedBugs'; count: number };

export interface Beat {
	id: string;
	when: Trigger;
	chat?: { from: CastId; text: string }[];
	email?: { from: CastId; subject: string; body: string };
	popup?: { from: CastId; title: string; body: string; button: string };
}

export interface Chatter {
	from: CastId;
	text: string;
	/** The earliest round for this line. */
	round?: RoundId;
	/** The people who must be on the team. */
	needs?: WorkerId[];
}

// People

export interface PersonWords {
	name: string;
	role: string;
}

export type Hair = 'tuft' | 'bun' | 'curls' | 'long' | 'bald' | 'flat' | 'spikes' | 'bob';
export type Gear = 'none' | 'cap' | 'headphones' | 'wizard' | 'glass' | 'beret' | 'antenna' | 'tie' | 'lanyard' | 'mug' | 'pearls' | 'moustache';

export interface Face {
	/** 1, 2 or 3: which skin colour of the computer's palette. */
	skin: 1 | 2 | 3;
	hair: Hair;
	/** 1, 2 or 3: which hair colour of the palette. */
	hairTone: 1 | 2 | 3;
	gear: Gear;
	/** The name of the shirt colour in computers.css. */
	shirt: 'intern' | 'developer' | 'wizard' | 'qa' | 'designer' | 'bot' | 'lead' | 'money';
}

export interface ComputerWords {
	model: string;
	system: string;
	office: string;
	boot: string;
}
