import type { Suit } from '../../core/cards.ts';

/** A boss table's twist. A new kind needs code in `klonk/run.ts`, `klonk/rules.ts` or `klonk/scoring.ts`. */
export type BossEffect =
	/** The stock deals 3 cards at a time. Only the top one plays. */
	| { kind: 'drawThree' }
	/** Each column starts with more face-down cards. */
	| { kind: 'buried'; cards: number }
	/** Cards of these suits add no points. */
	| { kind: 'suitNoPoints'; suits: Suit[] }
	/** Empty columns stay empty. */
	| { kind: 'lockedDoors' }
	/** More or fewer passes. */
	| { kind: 'passes'; delta: number }
	/** A column clear adds no mult. */
	| { kind: 'noClears' }
	/** One random Charm is turned off. */
	| { kind: 'muzzle' }
	/** Upgraded cards show no mark. */
	| { kind: 'blindfold' }
	/** The pot pays nothing. */
	| { kind: 'noPot' };

export interface BossDef {
	name: string;
	/** The first set it can show in. Twists that hit your build start at set 2. */
	from: number;
	text: string;
	effect: BossEffect;
}

export const BOSSES: Record<string, BossDef> = {
	threes: { name: 'Threes', from: 1, text: 'The stock deals 3 cards at a time. Only the top one plays.', effect: { kind: 'drawThree' } },
	buried: { name: 'Buried', from: 1, text: 'Each column starts with one more face-down card.', effect: { kind: 'buried', cards: 1 } },
	coldHearts: { name: 'Cold Hearts', from: 1, text: 'Hearts add no points.', effect: { kind: 'suitNoPoints', suits: ['H'] } },
	lockedDoors: { name: 'Locked Doors', from: 1, text: 'Empty columns stay empty.', effect: { kind: 'lockedDoors' } },
	tightFist: { name: 'Tight Fist', from: 1, text: 'One pass fewer.', effect: { kind: 'passes', delta: -1 } },
	dullClears: { name: 'Dull Clears', from: 1, text: 'A column clear adds no mult.', effect: { kind: 'noClears' } },
	muzzle: { name: 'Muzzle', from: 2, text: 'One random Charm is turned off for this table.', effect: { kind: 'muzzle' } },
	blindfold: { name: 'Blindfold', from: 2, text: 'Upgraded cards show no mark this table.', effect: { kind: 'blindfold' } },
	taxman: { name: 'Taxman', from: 2, text: 'The pot pays nothing this table.', effect: { kind: 'noPot' } },
};
