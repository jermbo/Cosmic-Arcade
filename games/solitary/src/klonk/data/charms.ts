import type { Suit } from '../../core/cards.ts';
import type { Rarity } from './numbers.ts';

/** What a Charm does. Add a Charm by reusing a kind; a new kind needs code in `klonk/scoring.ts` or `klonk/table.ts`. */
export type CharmEffect =
	/** Cards of these suits add more points when they go home. */
	| { kind: 'suitPoints'; suits: Suit[]; points: number }
	/** Cards of these ranks add their points this many times. */
	| { kind: 'rankPointsTimes'; min: number; max: number; times: number }
	/** Cards of these ranks add more mult when they go home. */
	| { kind: 'rankMult'; min: number; max: number; mult: number }
	/** Each face-down card turned up adds mult. */
	| { kind: 'flipMult'; mult: number }
	/** More draws each table. */
	| { kind: 'extraDraws'; draws: number }
	/** Coins when a long streak cashes in. */
	| { kind: 'streakCoins'; minCards: number; coins: number }
	/** A column clear multiplies the mult by this, not by the normal factor. */
	| { kind: 'clearFactor'; factor: number }
	/** Cards of one suit in a row in a streak add mult, each time the row reaches this length. */
	| { kind: 'suitRun'; length: number; mult: number }
	/** The first draws of each table do not end the streak. */
	| { kind: 'freeDraws'; count: number }
	/** Any card can go in an empty column. */
	| { kind: 'anyCardEmpty' }
	/** A long streak scores more. */
	| { kind: 'longStreak'; minCards: number; factor: number };

export interface CharmDef {
	name: string;
	rarity: Rarity;
	text: string;
	effect: CharmEffect;
}

export const CHARMS: Record<string, CharmDef> = {
	redLetter: {
		name: 'Red Letter',
		rarity: 'common',
		text: 'Hearts and Diamonds add +3 points each.',
		effect: { kind: 'suitPoints', suits: ['H', 'D'], points: 3 },
	},
	blackBook: {
		name: 'Black Book',
		rarity: 'common',
		text: 'Spades and Clubs add +3 points each.',
		effect: { kind: 'suitPoints', suits: ['S', 'C'], points: 3 },
	},
	lowRoad: {
		name: 'Low Road',
		rarity: 'common',
		text: 'Cards 2 to 5 add double points.',
		effect: { kind: 'rankPointsTimes', min: 2, max: 5, times: 2 },
	},
	courtFavor: {
		name: 'Court Favor',
		rarity: 'common',
		text: 'Jacks, Queens and Kings add +2 mult each.',
		effect: { kind: 'rankMult', min: 11, max: 13, mult: 2 },
	},
	deepDig: {
		name: 'Deep Dig',
		rarity: 'common',
		text: 'Each face-down card turned up adds +1 mult.',
		effect: { kind: 'flipMult', mult: 1 },
	},
	sparePocket: {
		name: 'Spare Pocket',
		rarity: 'common',
		text: '+3 draws each table.',
		effect: { kind: 'extraDraws', draws: 3 },
	},
	pennyJar: {
		name: 'Penny Jar',
		rarity: 'uncommon',
		text: '+1 Coin each time a streak of 4 or more cards cashes in.',
		effect: { kind: 'streakCoins', minCards: 4, coins: 1 },
	},
	cleanSweep: {
		name: 'Clean Sweep',
		rarity: 'uncommon',
		text: 'A column clear triples the mult, not doubles it.',
		effect: { kind: 'clearFactor', factor: 3 },
	},
	suitRun: {
		name: 'Suit Run',
		rarity: 'uncommon',
		text: '3 cards of one suit in a row in a streak: +4 mult.',
		effect: { kind: 'suitRun', length: 3, mult: 4 },
	},
	secondWind: {
		name: 'Second Wind',
		rarity: 'uncommon',
		text: 'The first draw of each table does not end the streak.',
		effect: { kind: 'freeDraws', count: 1 },
	},
	kingmaker: {
		name: 'Kingmaker',
		rarity: 'rare',
		text: 'Any card can go in an empty column.',
		effect: { kind: 'anyCardEmpty' },
	},
	longHaul: {
		name: 'Long Haul',
		rarity: 'rare',
		text: 'A streak of 6 or more cards scores ×1.5.',
		effect: { kind: 'longStreak', minCards: 6, factor: 1.5 },
	},
};
