import type { Suit } from '../core/cards.ts';
import { shuffle } from '../core/rng.ts';
import type { Hint, State } from '../core/types.ts';
import type { RunState } from './run.ts';
import { beginTable, type KlonkTable } from './table.ts';

// The Klonk tutorial: one rigged table that teaches by doing, then a look at the shop.
// The deal is set so each step works: A♥ over 2♥ (a flip and a clear), 4♥ over 5♥ (the same again),
// and a short stock of 4 cards with the 3♥ second, so one pass is quick. The other columns hold the
// rest of the deck face down, under black cards, so nothing else plays at first.

/** Passes in the tutorial table. */
export const TUTORIAL_PASSES = 2;
/** The tutorial's target. Its one streak scores 285. */
export const TUTORIAL_TARGET = 100;

const cardId = (suit: Suit, rank: number) => 'SHDC'.indexOf(suit) * 13 + rank - 1;

const AH = cardId('H', 1);
const H2 = cardId('H', 2);
const H3 = cardId('H', 3);
const H4 = cardId('H', 4);
const H5 = cardId('H', 5);

export function tutorialState(seed = 7): State {
	const tops: [string, number, number][] = [
		// column, face-down count, face-up top
		['t0', 1, cardId('S', 13)],
		['t3', 10, cardId('S', 12)],
		['t4', 10, cardId('C', 11)],
		['t5', 9, cardId('S', 9)],
		['t6', 9, cardId('C', 8)],
	];
	// The stock, bottom first. Drawn from the top: 6♣, then 3♥, then 10♣, then 10♠. None of the black ones plays.
	const stock = [cardId('S', 10), cardId('C', 10), H3, cardId('C', 6)];
	const fixed = new Set([AH, H2, H4, H5, ...stock, ...tops.map(([, , top]) => top)]);
	const rest = shuffle([...Array(52).keys()].filter((id) => !fixed.has(id)), seed);
	const piles: State['piles'] = { stock: [], waste: [], f0: [], f1: [], f2: [], f3: [] };
	for (let col = 0; col < 7; col++) piles[`t${col}`] = [];
	piles.t1 = [{ id: H2, up: false }, { id: AH, up: true }];
	piles.t2 = [{ id: H5, up: false }, { id: H4, up: true }];
	for (const [pile, down, top] of tops) {
		for (let i = 0; i < down; i++) piles[pile].push({ id: rest.pop()!, up: false });
		piles[pile].push({ id: top, up: true });
	}
	piles.stock = stock.map((id) => ({ id, up: false }));
	return { piles, noAuto: [], redeals: 0, wild: null, used: {} };
}

/** A tutorial run. It is never saved, so a real run in progress is safe. */
export function beginTutorial(run: RunState) {
	run.tutorial = true;
	beginTable(run);
	const table = run.table!;
	table.state = tutorialState();
	table.passes = TUTORIAL_PASSES;
	table.target = TUTORIAL_TARGET;
}

export type CoachSpot = 'score' | 'streak' | 'passes' | 'cash' | null;

export interface CoachStep {
	text: string;
	spot: CoachSpot;
	/** A step the player reads, then taps "Got it". */
	read?: boolean;
	/** The card or stock to light up. */
	hint?: (table: KlonkTable) => Hint | null;
	done?: (table: KlonkTable) => boolean;
}

const isHome = (table: KlonkTable, id: number) => table.progress.scored.includes(id);

function homeHint(table: KlonkTable, id: number): Hint | null {
	const state = table.session.state;
	for (const pile of table.rules.pileIds) {
		const index = state.piles[pile].findIndex((c) => c.id === id);
		if (index < 0) continue;
		if (table.rules.kind(pile) === 'foundation' || !state.piles[pile][index].up) return null;
		const to = table.rules.foundationFor(state, id);
		return to ? { kind: 'move', move: { from: pile, index, to }, score: 0 } : null;
	}
	return null;
}

const stockHint = (): Hint => ({ kind: 'stock', score: 0, text: 'Draw' });

const wasteTop = (table: KlonkTable) => table.session.state.piles.waste.at(-1)?.id ?? null;

export const TUTORIAL_STEPS: CoachStep[] = [
	{
		text: 'Klonk is Klondike with a score to beat. Get your score up to the target to clear the table. You do not need to finish the deal.',
		spot: 'score',
		read: true,
	},
	{
		text: 'Send the A♥ home. Tap it twice, or drag it up to an empty spot at the top.',
		spot: null,
		hint: (table) => homeHint(table, AH),
		done: (table) => isHome(table, AH),
	},
	{
		text: 'Each card home adds its rank in points (Ace = 1) and +1 mult. The card under it turned up: +2 points. That is your streak, down here. Now send the 2♥ home.',
		spot: 'streak',
		hint: (table) => homeHint(table, H2),
		done: (table) => isHome(table, H2),
	},
	{
		text: 'You emptied a column: +5 mult. Your streak keeps growing for this whole pass through the stock. Drawing is free.',
		spot: 'streak',
		read: true,
	},
	{
		text: 'Tap the stock to draw until the 3♥ shows. Then send it home.',
		spot: null,
		hint: (table) => (wasteTop(table) === H3 ? homeHint(table, H3) : stockHint()),
		done: (table) => isHome(table, H3),
	},
	{
		text: 'Keep the streak going: send the 4♥ home, then the 5♥ under it.',
		spot: 'streak',
		hint: (table) => homeHint(table, isHome(table, H4) ? H5 : H4),
		done: (table) => isHome(table, H5),
	},
	{
		text: 'Another clear: +5 mult. You have 2 passes on this table (up top). Draw the rest of the stock, then tap the empty stock to turn it over. That ends the pass and cashes your streak in: points × mult.',
		spot: 'passes',
		hint: () => stockHint(),
		done: (table) => table.progress.score > 0,
	},
	{
		text: 'Klonk! You passed the target. Cash out now for Coins: base pay, a bonus for each pass you did not use, and a bonus for points past the target. Or play on for more, but if you run out of moves, you lose the bonuses.',
		spot: 'cash',
		done: (table) => table.ended,
	},
];

export const TUTORIAL_SHOP =
	'This is the shop. Coins buy packs, and you keep one card from each. Charms are boosts that stay with you. Tricks are one-use moves. Upgrades make one card better for the whole run. Buy a pack, then tap Next table.';
