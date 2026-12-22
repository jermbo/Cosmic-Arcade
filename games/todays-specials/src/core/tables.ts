/**
 * What each card means. The words live in data/tables.json, the only copy:
 * `npm run tables` writes them into the rulebook pages of the site too.
 */
import data from '../data/tables.json' with { type: 'json' };
import type { Card } from './deck.ts';
import { SUITS, isRed } from './deck.ts';

export interface Table {
	head: string[];
	/** Columns that the rulebook shows in italics. */
	italic?: number[];
	rows: string[][];
}

export type TableId = keyof typeof data;

export const TABLES = data as Record<TableId, Table>;

/** The cells of the row for this card's rank, without the rank column. */
const byRank = (id: TableId, card: Card) => TABLES[id].rows[card.rank].slice(1);

/** A table with a Red column and a Black column. */
const byColor = (id: TableId, card: Card) => byRank(id, card)[isRed(card) ? 0 : 1];

export const restaurantName = (card: Card) => byColor('restaurantName', card);
export const tagline = (card: Card) => byColor('tagline', card);
export const dishName = (card: Card) => byColor('dishName', card);

/** A name table has one column for each suit, in the order of SUITS. */
const bySuit = (id: TableId, card: Card) => byRank(id, card)[SUITS.indexOf(card.suit)];

export const cookName = (card: Card) => bySuit('cookName', card);
export const clientName = (card: Card) => bySuit('clientName', card);
export const placeName = (card: Card) => bySuit('placeName', card);
export const ingredientName = (card: Card) => bySuit('ingredientName', card);

export function classOf(card: Card) {
	// The class table lists the suits in the order of SUITS.
	const [, name, line] = TABLES.class.rows[SUITS.indexOf(card.suit)];
	return { name, line };
}

export function personalityOf(card: Card) {
	const [name, line] = byRank('personality', card);
	return { name, line };
}

export function callingOf(card: Card) {
	const [name, line] = byRank('calling', card);
	return { name, line };
}

export const clientOf = (card: Card) => byRank('client', card)[0];
export const eventOf = (card: Card) => byRank('event', card)[0];
export const locationOf = (card: Card) => byRank('location', card)[0];

/** How many exploration flips the urgency card gives. */
export function urgencyFlips(card: Card): number {
	// The rows are the ranges A-3, 4-6, 7-9 and 10-K.
	const row = card.rank < 9 ? Math.floor(card.rank / 3) : 3;
	return Number(TABLES.urgency.rows[row][1]);
}

const DISPOSITION = {
	H: 'Friendly, open, willing',
	D: 'Unfriendly, guarded, complicated',
	S: 'Thriving, active, working',
	C: 'Ruined, broken, abandoned',
} as const;

/** Red is something alive, black is something built. The suit says how you find it. */
export function encounterOf(card: Card) {
	const red = isRed(card);
	const [scene, first, second, ask] = byRank(red ? 'exploreRed' : 'exploreBlack', card);
	// Red columns are Hearts then Diamonds. Black columns are Spades then Clubs.
	const twist = card.suit === 'H' || card.suit === 'S' ? first : second;
	return { kind: red ? 'Something alive' : 'Something built', mood: DISPOSITION[card.suit], scene, twist, ask };
}

const AMOUNT = {
	H: 'A lot of it',
	D: 'Just a trace',
	S: 'Front and center',
	C: 'Barely there',
} as const;

/** Red is something to eat, black frames or finishes the dish. The suit says how much. */
export function cookingOf(card: Card) {
	const red = isRed(card);
	const [prompt, first, second] = byRank(red ? 'cookRed' : 'cookBlack', card);
	const how = card.suit === 'H' || card.suit === 'S' ? first : second;
	return { kind: red ? 'Something edible' : 'Something to finish it', amount: AMOUNT[card.suit], prompt, how };
}

export const reactionOf = (card: Card) => byRank('reaction', card)[0];

export function complicationOf(card: Card) {
	return { kind: isRed(card) ? 'A person problem' : 'A thing problem', text: byColor('complication', card) };
}
