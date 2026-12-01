import { companyValue, type IpoResult } from './ipo.ts';
import type { GameState } from './types.ts';

/** The best results of the player, over all companies. */
export interface Records {
	fastestIpo: number | null;
	biggestValue: number;
	ipos: number;
	mostSquashed: number;
	bestCombo: number;
	/** Totals over all companies, up to the last IPO or new company. */
	conflicts: number;
	taps: number;
}

export function emptyRecords(): Records {
	return { fastestIpo: null, biggestValue: 0, ipos: 0, mostSquashed: 0, bestCombo: 0, conflicts: 0, taps: 0 };
}

/** The records with the bests of the company that runs now. */
export function withRunBests(records: Records, game: GameState): Records {
	return {
		...records,
		biggestValue: Math.max(records.biggestValue, companyValue(game)),
		mostSquashed: Math.max(records.mostSquashed, game.stats.squashed),
		bestCombo: Math.max(records.bestCombo, game.stats.bestCombo),
	};
}

/** Adds the totals of a company that ends. */
export function withEndedRun(records: Records, game: GameState): Records {
	const best = withRunBests(records, game);
	return { ...best, conflicts: best.conflicts + game.stats.conflicts, taps: best.taps + game.stats.taps };
}

export function withIpo(records: Records, game: GameState, result: IpoResult): Records {
	const ended = withEndedRun(records, game);
	return {
		...ended,
		ipos: ended.ipos + 1,
		fastestIpo: ended.fastestIpo === null ? result.seconds : Math.min(ended.fastestIpo, result.seconds),
	};
}
