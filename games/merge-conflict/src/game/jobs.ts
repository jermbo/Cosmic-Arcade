import type { ProductDef, ProductJob } from '#catalog';

// The rules of each product job, all in one place. A new job needs its shape in config/shapes.ts,
// an entry here and a status line in ui/windows/job-status.ts.

/** What the live products add to the whole company. */
export interface Boosts {
	/** The part of new bugs that never come. */
	bugCut: number;
	bountyBoost: number;
	codeBoost: number;
	/** The part that "other products" earn on top. */
	halo: number;
}

/** The money that a job can look at to value one more feature. */
export interface Earnings {
	all: number;
	own: number;
}

interface JobRules<Job> {
	/** Adds what the product gives to the whole company. */
	boost?: (boosts: Boosts, job: Job, level: number) => void;
	/** Times the normal income, at a moment of the company. */
	incomeFactor?: (job: Job, time: number) => number;
	/** The product pays nothing until this many seconds pass, and then all at once. */
	payEverySeconds?: (job: Job) => number;
	/** What the job adds to the worth of one more feature, as money each second. */
	featureWorth?: (job: Job, earnings: Earnings) => number;
	/** The boost for "other products" leaves this one out. */
	skipsHalo?: boolean;
}

type JobOf<Kind extends ProductJob['kind']> = Extract<ProductJob, { kind: Kind }>;

const JOB_RULES: { [Kind in ProductJob['kind']]: JobRules<JobOf<Kind>> } = {
	steady: {},
	invoice: {
		incomeFactor: (job) => job.bonus,
		payEverySeconds: (job) => job.everySeconds,
	},
	antibug: {
		boost: (boosts, job, level) => {
			boosts.bugCut += Math.min(job.maxRateCut, job.rateCut * level);
			boosts.bountyBoost += job.bountyBoost * level;
		},
	},
	codeBoost: {
		boost: (boosts, job, level) => {
			boosts.codeBoost += job.perLevel * level;
		},
		// More code is worth about half as much as the same part of more money.
		featureWorth: (job, earnings) => job.perLevel * earnings.all * 0.5,
	},
	volatile: {
		incomeFactor: (job, time) => marketFactor(job.low, job.high, job.period, time),
	},
	halo: {
		boost: (boosts, job, level) => {
			boosts.halo += job.perLevel * level;
		},
		featureWorth: (job, earnings) => job.perLevel * (earnings.all - earnings.own),
		skipsHalo: true,
	},
};

export function jobRules(job: ProductJob): JobRules<ProductJob> {
	// Each entry takes its own kind of job, and the key is that kind.
	return JOB_RULES[job.kind] as JobRules<ProductJob>;
}

export function productBoosts(products: ProductDef[], level: (product: ProductDef) => number): Boosts {
	const boosts: Boosts = { bugCut: 0, bountyBoost: 0, codeBoost: 0, halo: 0 };
	for (const product of products) jobRules(product.job).boost?.(boosts, product.job, level(product));
	return boosts;
}

/** How far a volatile product is from its normal income at a time. */
export function marketFactor(low: number, high: number, period: number, time: number): number {
	const turn = (time / period) * Math.PI * 2;
	const wave = Math.sin(turn) * 0.75 + Math.sin(turn * 2.7 + 1.3) * 0.25;
	return low + ((wave + 1) / 2) * (high - low);
}
