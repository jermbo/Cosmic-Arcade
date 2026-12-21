import type { Rarity } from './numbers.ts';

/** What a Trick does when used. Add a Trick by reusing a kind; a new kind needs code in `klonk/table.ts`. */
export type TrickEffect =
	/** Undo the last moves, but never back past a turnover. */
	| { kind: 'rewind'; moves: number }
	/** See the next stock cards. */
	| { kind: 'peek'; cards: number }
	/** More passes this table. */
	| { kind: 'passes'; passes: number }
	/** Turn up the deepest face-down card in the column that hides the most. */
	| { kind: 'lift' }
	/** The next card placed on a column ignores color. */
	| { kind: 'anyColor' }
	/** The next turnover keeps the streak going. */
	| { kind: 'hold' };

export interface TrickDef {
	name: string;
	rarity: Rarity;
	text: string;
	effect: TrickEffect;
}

export const TRICKS: Record<string, TrickDef> = {
	peek: {
		name: 'Peek',
		rarity: 'common',
		text: 'See the next 3 stock cards.',
		effect: { kind: 'peek', cards: 3 },
	},
	extraPass: {
		name: 'Extra Pass',
		rarity: 'common',
		text: '+1 pass this table.',
		effect: { kind: 'passes', passes: 1 },
	},
	lift: {
		name: 'Lift',
		rarity: 'common',
		text: 'Turn up a face-down card in the column that hides the most.',
		effect: { kind: 'lift' },
	},
	anyColor: {
		name: 'Any Color',
		rarity: 'uncommon',
		text: 'The next card you place on a column ignores color.',
		effect: { kind: 'anyColor' },
	},
	hold: {
		name: 'Hold',
		rarity: 'uncommon',
		text: 'Your next turnover keeps the streak going.',
		effect: { kind: 'hold' },
	},
	rewind: {
		name: 'Rewind',
		rarity: 'rare',
		text: 'Undo your last 3 moves. It stops at a turnover.',
		effect: { kind: 'rewind', moves: 3 },
	},
};
