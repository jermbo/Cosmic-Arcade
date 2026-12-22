// Joins the config files into the lists that the game reads. Numbers, words and looks meet here.
// Nothing here is for tuning: change a file in config/.
import { MANAGER_IDS, PERSON_IDS, PRODUCT_IDS, ROUND_IDS, WORKER_IDS, BUG_IDS, GIANT_IDS } from '#config/ids.ts';
import type { BugKindId, CastId, ManagerId, ProductId, RoundId, WorkerId } from '#config/ids.ts';
import { FACES, MANAGER_FACES, WORKER_FACES } from '#config/look/people.ts';
import { BUG_NUMBERS } from '#config/progression/bugs.ts';
import { CONFLICT_NUMBERS } from '#config/progression/conflicts.ts';
import { GIANT_VALUES } from '#config/progression/giants.ts';
import { MANAGER_NUMBERS } from '#config/progression/managers.ts';
import { AWAY, CONFLICTS, MANAGERS } from '#config/progression/pace.ts';
import { PRODUCT_NUMBERS } from '#config/progression/products.ts';
import { ROUND_NUMBERS } from '#config/progression/rounds.ts';
import { UPGRADE_NUMBERS } from '#config/progression/upgrades.ts';
import { WORKER_NUMBERS } from '#config/progression/workers.ts';
import type * as Shape from '#config/shapes.ts';
import { BUG_WORDS } from '#config/words/bugs.ts';
import { GIANT_WORDS } from '#config/words/company.ts';
import { COMPUTER_WORDS } from '#config/words/computers.ts';
import { CONFLICT_WORDS } from '#config/words/conflicts.ts';
import { MANAGER_WORDS } from '#config/words/managers.ts';
import { PEOPLE_WORDS } from '#config/words/people.ts';
import { PRODUCT_WORDS } from '#config/words/products.ts';
import { ROUND_WORDS } from '#config/words/rounds.ts';
import { TEXT } from '#config/words/screens.ts';
import { UPGRADE_WORDS } from '#config/words/upgrades.ts';
import { WORKER_WORDS } from '#config/words/workers.ts';

export type * from '#config/ids.ts';
export type { Beat, Bonus, Chatter, Face, Gear, Goal, Hair, ProductJob, SideShow, Trigger, UpgradeEffect } from '#config/shapes.ts';
export { IPO_TEAM, TITLE_TEAM } from '#config/look/people.ts';
export { AWAY_NOTES, BEATS, CHATTER } from '#config/words/story.ts';

/** A round as a number, from 0 at the start. */
export function roundIndex(id: RoundId): number {
	return ROUND_IDS.indexOf(id);
}

export type WorkerDef = Shape.WorkerNumbers & Shape.WorkerWords & { id: WorkerId; unlockRound: number; cast: CastId };

export const WORKERS: WorkerDef[] = WORKER_IDS.map((id) => ({
	id,
	...WORKER_NUMBERS[id],
	...WORKER_WORDS[id],
	unlockRound: roundIndex(WORKER_NUMBERS[id].unlock),
	cast: WORKER_FACES[id],
}));

export type ProductDef = Shape.ProductNumbers & Shape.ProductWords & { id: ProductId; unlockRound: number };

export const PRODUCTS: ProductDef[] = PRODUCT_IDS.map((id) => {
	const numbers = PRODUCT_NUMBERS[id];
	const words = PRODUCT_WORDS[id];
	const seconds = numbers.job.kind === 'invoice' ? numbers.job.everySeconds : undefined;
	return { id, ...numbers, ...words, jobText: fill(words.jobText, { seconds }), unlockRound: roundIndex(numbers.unlock) };
});

export type ManagerDef = Shape.ManagerWords & { id: ManagerId; cost: number; unlockRound: number; cast: CastId };

export const MANAGER_LIST: ManagerDef[] = MANAGER_IDS.map((id) => ({
	id,
	...MANAGER_WORDS[id],
	blurb: fill(MANAGER_WORDS[id].blurb, { percent: asPercent(MANAGERS.hireBudget), taps: MANAGERS.typistTapsPerSecond }),
	cost: MANAGER_NUMBERS[id].cost,
	unlockRound: roundIndex(MANAGER_NUMBERS[id].unlock),
	cast: MANAGER_FACES[id],
}));

export type UpgradeDef = Shape.UpgradeWords &
	Omit<Shape.UpgradeNumbers, 'needs'> & {
		id: string;
		needs: Omit<Shape.UpgradeNumbers['needs'], 'round'> & { round?: number };
	};

export const UPGRADES: UpgradeDef[] = (Object.keys(UPGRADE_NUMBERS) as (keyof typeof UPGRADE_NUMBERS)[]).map((id) => {
	const { cost, needs, effect }: Shape.UpgradeNumbers = UPGRADE_NUMBERS[id];
	const { name, blurb } = UPGRADE_WORDS[id];
	return {
		id,
		name,
		blurb: fill(blurb, effectNumbers(effect)),
		cost,
		needs: { ...needs, round: needs.round && roundIndex(needs.round) },
		effect,
	};
});

export type RoundDef = Shape.RoundNumbers & { id: RoundId; name: string; pitch: string; unlocks: string[] };

export const ROUNDS: RoundDef[] = ROUND_IDS.map((id, index) => ({
	id,
	...ROUND_NUMBERS[id],
	name: ROUND_WORDS[id].name,
	pitch: ROUND_WORDS[id].pitch,
	unlocks: unlocksOf(id, index),
}));

export const CONFLICT_START_ROUND = roundIndex(CONFLICTS.startRound);

export type BugKind = Shape.BugNumbers & Shape.BugWords & { id: BugKindId };

export const BUG_KINDS: BugKind[] = BUG_IDS.map((id) => ({ id, ...BUG_NUMBERS[id], ...BUG_WORDS[id] }));

export type Choice = Omit<Shape.ChoiceNumbers, 'buff'> &
	Omit<Shape.ChoiceWords, 'bonusName'> & { buff?: Shape.Bonus & { label: string } };

export interface ConflictDef {
	id: string;
	round: number;
	needs?: WorkerId[];
	a: CastId;
	b: CastId;
	file: string;
	mine: Choice;
	theirs: Choice;
}

export const CONFLICT_LIST: ConflictDef[] = (Object.keys(CONFLICT_NUMBERS) as (keyof typeof CONFLICT_NUMBERS)[]).map((id) => {
	const numbers: Shape.ConflictNumbers = CONFLICT_NUMBERS[id];
	const words = CONFLICT_WORDS[id];
	return {
		id,
		round: roundIndex(numbers.round),
		needs: numbers.needs,
		a: words.a,
		b: words.b,
		file: words.file,
		mine: choice(numbers.mine, words.mine),
		theirs: choice(numbers.theirs, words.theirs),
	};
});

export type CastMember = Shape.PersonWords & Shape.Face;

export const CAST = Object.fromEntries(PERSON_IDS.map((id) => [id, { ...PEOPLE_WORDS[id], ...FACES[id] }])) as Record<CastId, CastMember>;

export const GIANTS = GIANT_IDS.map((id) => ({ id, ...GIANT_WORDS[id], value: GIANT_VALUES[id] }));

/** One computer for each round that you play in, and one for the IPO screen. */
export const COMPUTERS = [...ROUND_IDS.filter((id) => id !== 'ipo'), 'public' as const].map((id) => ({ id, ...COMPUTER_WORDS[id] }));

/** Puts numbers into the `{name}` places of a line. A place with no number stays, and a test finds it. */
export function fill(line: string, values: Record<string, number | undefined>): string {
	return line.replace(/\{(\w+)\}/g, (place, name: string) => (values[name] === undefined ? place : String(values[name])));
}

function asPercent(part: number): number {
	return Math.round(part * 1000) / 10;
}

function effectNumbers(effect: Shape.UpgradeEffect): Record<string, number> {
	switch (effect.kind) {
		case 'worker':
		case 'product':
		case 'tap':
		case 'bounty':
			return { mult: effect.mult };
		case 'tapShare':
			return { percent: asPercent(effect.add) };
		case 'bugRate':
			return { percent: asPercent(1 - effect.mult) };
		case 'allCode':
		case 'allIncome':
			return { percent: asPercent(effect.mult - 1) };
		case 'away':
			return { percent: asPercent(effect.efficiency), normal: asPercent(AWAY.efficiency) };
	}
}

function choice(numbers: Shape.ChoiceNumbers, words: Shape.ChoiceWords): Choice {
	const { buff, ...effects } = numbers;
	const { bonusName = '', promise, ...rest } = words;
	const { cashSeconds, codeSeconds } = effects;
	return {
		...effects,
		...rest,
		promise: fill(promise, { ...buff, cashSeconds, codeSeconds }),
		buff: buff && { ...buff, label: bonusName },
	};
}

/** What a round opens: whatever the other files unlock in it, then its own extra lines. */
function unlocksOf(id: RoundId, index: number): string[] {
	if (index === 0) return [];
	return [
		...WORKERS.filter((worker) => worker.unlockRound === index).map((worker) => worker.plural),
		...PRODUCTS.filter((product) => product.unlockRound === index).map((product) => product.name),
		...MANAGER_LIST.filter((manager) => manager.unlockRound === index).map((manager) => manager.title),
		...(CONFLICTS.startRound === id ? [TEXT.funding.conflictsUnlock] : []),
		...ROUND_WORDS[id].alsoOpens,
	];
}
