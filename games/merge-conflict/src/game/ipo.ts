import { GIANTS, ROUNDS } from '#catalog';
import { IPO } from '#config/progression/pace.ts';
import { TIERS } from '#config/words/company.ts';
import { newCompany, teamSize, totalFeatures } from './company.ts';
import { canRaise, isIpoNext } from './funding.ts';
import { awayLimit, prestigeMult } from './rates.ts';
import type { GameState } from './types.ts';

export interface IpoResult {
	company: string;
	value: number;
	seconds: number;
	earned: number;
	team: number;
	features: number;
	squashed: number;
	conflicts: number;
	taps: number;
	bestCombo: number;
	newShares: number;
	bonusBefore: number;
	bonusAfter: number;
	/** Away limits in seconds, before and after this IPO. */
	awayBefore: number;
	awayAfter: number;
	tier: string;
	rank: number;
}

export function companyValue(game: GameState): number {
	return game.earned * IPO.valueMultiple * IPO.valueGrowth ** game.ipos;
}

export function tierName(ipos: number): string {
	return TIERS[Math.min(ipos, TIERS.length - 1)];
}

/** Your place on the list of giants. 1 is the top. */
export function giantRank(value: number): number {
	return GIANTS.filter((giant) => giant.value > value).length + 1;
}

export interface ListEntry {
	name: string;
	motto: string | null;
	value: number;
	rank: number;
	you: boolean;
}

/** The Big Tech List with your company in its place, the largest first. */
export function bigTechList(company: string, value: number): ListEntry[] {
	const giants = GIANTS.map((giant) => ({ name: giant.name, motto: giant.motto, value: giant.value, you: false }));
	return [...giants, { name: company, motto: null, value, you: true }]
		.sort((a, b) => b.value - a.value)
		.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

/** The part that a number of shares adds to code and money. */
export function shareBonus(shares: number): number {
	return shares * IPO.bonusPerShare;
}

export function sharesForIpo(game: GameState): number {
	const goal = ipoEarnGoal(game);
	return Math.floor(IPO.sharesAtGoal * Math.sqrt(game.earned / goal));
}

export function canGoPublic(game: GameState): boolean {
	return isIpoNext(game) && canRaise(game);
}

/** Ends this company and starts the bigger one. Returns null when the goals are not met. */
export function goPublic(game: GameState): { result: IpoResult; next: GameState } | null {
	if (!canGoPublic(game)) return null;
	const newShares = sharesForIpo(game);
	const value = companyValue(game);
	const next = newCompany(game.company, game.seed);
	next.ipos = game.ipos + 1;
	next.shares = game.shares + newShares;
	// The story and the tutorial belong to the founder, not to one company.
	next.tutorial = -1;

	return {
		next,
		result: {
			company: game.company,
			value,
			seconds: game.elapsed,
			earned: game.earned,
			team: teamSize(game),
			features: totalFeatures(game),
			squashed: game.stats.squashed,
			conflicts: game.stats.conflicts,
			taps: game.stats.taps,
			bestCombo: game.stats.bestCombo,
			newShares,
			bonusBefore: prestigeMult(game.shares) - 1,
			bonusAfter: prestigeMult(next.shares) - 1,
			awayBefore: awayLimit(game.ipos),
			awayAfter: awayLimit(next.ipos),
			tier: tierName(next.ipos),
			rank: giantRank(value),
		},
	};
}

function ipoEarnGoal(game: GameState): number {
	const goal = ROUNDS[ROUNDS.length - 1].goals.find((candidate) => candidate.kind === 'earned');
	return (goal?.amount ?? 1) * IPO.goalGrowth ** game.ipos;
}
