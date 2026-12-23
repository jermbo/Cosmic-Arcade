/** The modes, as data: names, words and starting boards. The rules of each one are in game.ts. */
import { GROW_GOALS, IN_STEP, POWERS } from './tuning.ts';
import type { ModeId, PowerId } from './types.ts';

const goals = `${GROW_GOALS.slice(0, -1).join(', ')} and ${GROW_GOALS[GROW_GOALS.length - 1]}`;

export interface Mode {
	id: ModeId;
	name: string;
	/** One line for the menu. */
	blurb: string;
	/** Shown under the board in the first moves. */
	hint: string;
	/** The rules, for "How to play". */
	rules: string[];
	boards: { rows: number; cols: number }[];
}

export const MODES: Mode[] = [
	{
		id: 'classic',
		name: 'Classic',
		blurb: 'Slide, join, reach 2048.',
		hint: 'Swipe to slide. Two equal tiles join.',
		rules: ['Two equal tiles that meet join into one.', 'Each move adds a new 2 or 4.', 'Make 2048, then keep going as far as you can.'],
		boards: [{ rows: 4, cols: 4 }],
	},
	{
		id: 'orders',
		name: 'Orders',
		blurb: 'Send tiles off for Coins.',
		hint: 'Make a tile from an order, then tap it.',
		rules: ['Two orders wait above the board. Each one asks for a tile.', 'A tile that fits an order glows. Tap it to send it off for Coins and a free space.', 'Orders never run out of time, so you can keep a tile and build it bigger.'],
		boards: [{ rows: 4, cols: 4 }],
	},
	{
		id: 'grow',
		name: 'Grow',
		blurb: 'Earn a bigger board.',
		hint: `Make a ${GROW_GOALS[0]} and the board grows.`,
		rules: ['You start on a 3×3 board.', `Make ${goals} to add a row or a column. You pick the side.`],
		boards: [{ rows: 3, cols: 3 }],
	},
	{
		id: 'frost',
		name: 'Frost',
		blurb: 'Crack the ice.',
		hint: 'Join tiles beside the ice to crack it.',
		rules: ['Every few moves a tile freezes. It can\'t slide or join, and it blocks the others.', 'Join two tiles right beside it to crack the ice. Thick ice needs two joins.', 'Your biggest tile never freezes.'],
		boards: [{ rows: 4, cols: 4 }],
	},
	{
		id: 'twins',
		name: 'Twins',
		blurb: 'One swipe, two boards.',
		hint: 'One swipe moves both boards.',
		rules: ['Every swipe moves both boards.', `When both boards join tiles in the same swipe, you get ${IN_STEP}× the points.`, 'The game ends when neither board can move.'],
		boards: [
			{ rows: 3, cols: 4 },
			{ rows: 3, cols: 4 },
		],
	},
	{
		id: 'wild',
		name: 'Wild',
		blurb: 'Big joins earn powers.',
		hint: `Make a ${POWERS.earnAt} or more to earn a power.`,
		rules: [`Each join that makes ${POWERS.earnAt} or more earns a power. You can hold ${POWERS.slots}.`, `Make a ${POWERS.extraSlotAt} to open one more slot.`, 'Tap a power, then tap a tile. Tap the power again to put it back.', 'Using a power is not a move, so no new tile comes in.', 'When the board is full, a power can still save you.'],
		boards: [{ rows: 4, cols: 4 }],
	},
];

export interface PowerWords {
	name: string;
	/** Shown under the board while the power waits for a tile. Keep it to one line on a phone. */
	aim: string;
	/** What it does, for "How to play". */
	what: string;
	/** When to use it. */
	tip: string;
}

/** The powers of Wild mode, in words. What they do is in powers.ts. */
export const POWER_WORDS: Record<PowerId, PowerWords> = {
	wild: {
		name: 'Wild',
		aim: 'Tap a tile. It will join with any number.',
		what: 'Turns a tile into a star. The star joins with the next number it meets and doubles it. Two stars don\'t join.',
		tip: 'Use it on a small tile next to your biggest one.',
	},
	bubble: {
		name: 'Bubble',
		aim: 'Tap a tile to pop it off the board.',
		what: 'Pops one tile off the board. It gives no points.',
		tip: 'Use it on a small tile that is stuck in a bad spot.',
	},
	swap: {
		name: 'Swap',
		aim: 'Tap two tiles to trade their places.',
		what: 'Two tiles trade places, from anywhere on the board.',
		tip: 'Use it to put a big tile back in its corner.',
	},
	magnet: {
		name: 'Magnet',
		aim: 'Tap a number to pull its matches in.',
		what: 'Pulls tiles with the same number into the one you tap, from anywhere on the board. Two 8s make a 16, and four 8s make a 32. With three, one stays behind. It is gray when no tiles match.',
		tip: 'Use it when matching tiles are far apart.',
	},
};

export const POWER_IDS = Object.keys(POWER_WORDS) as PowerId[];

export const MODE_IDS = MODES.map((m) => m.id);
export const modeById = (id: ModeId) => MODES.find((m) => m.id === id)!;
