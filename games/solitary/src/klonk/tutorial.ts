import type { Suit } from '../core/cards.ts';
import { shuffle } from '../core/rng.ts';
import type { Hint, State } from '../core/types.ts';
import type { RunState } from './run.ts';
import { beginTable, type KlonkTable } from './table.ts';

// The Klonk tutorial: one rigged table that teaches by doing, then a look at the shop.
// The deal is set so each step works: A♥ over 2♥ (a flip and a clear), 4♥ over 5♥ (the same again),
// and 3♥ on top of the stock. Every other column shows a black card, so nothing else plays at first.

/** Draws in the tutorial table: few, so the counter matters. */
export const TUTORIAL_DRAWS = 8;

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
		['t3', 3, cardId('S', 12)],
		['t4', 4, cardId('C', 11)],
		['t5', 5, cardId('S', 9)],
		['t6', 6, cardId('C', 8)],
	];
	const fixed = new Set([AH, H2, H3, H4, H5, ...tops.map(([, , top]) => top)]);
	const rest = shuffle([...Array(52).keys()].filter((id) => !fixed.has(id)), seed);
	const piles: State['piles'] = { stock: [], waste: [], f0: [], f1: [], f2: [], f3: [] };
	for (let col = 0; col < 7; col++) piles[`t${col}`] = [];
	piles.t1 = [{ id: H2, up: false }, { id: AH, up: true }];
	piles.t2 = [{ id: H5, up: false }, { id: H4, up: true }];
	for (const [pile, down, top] of tops) {
		for (let i = 0; i < down; i++) piles[pile].push({ id: rest.pop()!, up: false });
		piles[pile].push({ id: top, up: true });
	}
	piles.stock = rest.map((id) => ({ id, up: false }));
	piles.stock.push({ id: H3, up: false }); // the first draw
	return { piles, noAuto: [], redeals: 0, wild: null, used: {} };
}

/** A tutorial run. It is never saved, so a real run in progress is safe. */
export function beginTutorial(run: RunState) {
	run.tutorial = true;
	beginTable(run);
	const table = run.table!;
	table.state = tutorialState();
	table.drawsLeft = TUTORIAL_DRAWS;
}

export type CoachSpot = 'score' | 'streak' | 'draws' | 'cash' | null;

export interface CoachStep {
	text: string;
	spot: CoachSpot;
	/** A step the player reads, then taps "Got it". */
	read?: boolean;
	/** The card or stock to light up. */
	hint?: (table: KlonkTable) => Hint | null;
	done?: (table: KlonkTable) => boolean;
}

const isHome = (table: KlonkTable, id: number) => table.t.scored.includes(id);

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

export const TUTORIAL_STEPS: CoachStep[] = [
	{
		text: 'Klonk is Klondike with a score to beat. Get your score up to the target to clear the table.',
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
		text: 'Each card home adds its rank as points (Ace = 1) and +1 mult. The card under it turned up: +2 points. That is your streak, down here. Now send the 2♥ home.',
		spot: 'streak',
		hint: (table) => homeHint(table, H2),
		done: (table) => isHome(table, H2),
	},
	{
		text: 'You emptied a column, so the mult doubled. Now tap the stock to draw. A draw cashes your streak in: points × mult.',
		spot: 'streak',
		hint: () => stockHint(),
		done: (table) => table.t.score > 0,
	},
	{
		text: 'Klonk! That went to your score. But you only get a few draws, and each draw ends the streak. So dig for a long streak before you draw.',
		spot: 'draws',
		read: true,
	},
	{
		text: 'Build a longer streak: send the 3♥, then the 4♥, then the 5♥ home. Do not draw yet.',
		spot: 'streak',
		hint: (table) => homeHint(table, [H3, H4, H5].find((id) => !isHome(table, id)) ?? H5),
		done: (table) => isHome(table, H5),
	},
	{
		text: 'Look at that mult: another clear doubled it. Draw to cash it in.',
		spot: 'streak',
		hint: () => stockHint(),
		done: (table) => table.t.score >= table.target,
	},
	{
		text: 'You passed the target! Cash out now for Coins: base pay, +1 for each draw left, and a bonus for every point past the target. Or play on for a bigger bonus, but if you run out of moves, you lose it.',
		spot: 'cash',
		done: (table) => table.ended,
	},
];

export const TUTORIAL_SHOP =
	'This is the shop. Coins buy packs, and you keep one card from each. Charms are boosts that stay with you. Tricks are one-use moves. Upgrades make one card better for the whole run. Buy a pack, then tap Next table.';
