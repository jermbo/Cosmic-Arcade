import type { CheatId } from '../core/types.ts';

export interface CheatDef {
	name: string;
	/** Uses a game. Tune after play-tests. */
	uses: number;
	/** The toast the first time a player finds it. */
	found: string;
}

/** The hidden Klondike cheats. The game never lists them: a player finds each by a gesture. */
export const CHEATS: Record<CheatId, CheatDef> = {
	tuck: {
		name: 'Tuck',
		uses: 1,
		found: 'You found Tuck: a lone card slips under the stock.',
	},
	wild: {
		name: 'Wild',
		uses: 1,
		found: 'You found Wild: this card plays on either color until it goes home.',
	},
	reshuffle: {
		name: 'Reshuffle',
		uses: 1,
		found: 'You found Reshuffle: the stock gets a new order.',
	},
};

export const CHEAT_IDS = Object.keys(CHEATS) as CheatId[];
