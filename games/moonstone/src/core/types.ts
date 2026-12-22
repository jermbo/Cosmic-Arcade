/** The words the rules use. */

/** The seven stones, in the order the board deals them. */
export const STONES = ['garnet', 'sapphire', 'amber', 'jade', 'amethyst', 'copper', 'rose'] as const;
export type Stone = (typeof STONES)[number];

/** What a special piece does when it goes off. */
export type Special = 'comet-row' | 'comet-column' | 'supernova' | 'moonstone';

export interface Piece {
	/** Stays the same while the piece moves, so the screen can follow it. */
	id: number;
	/** A moonstone has no stone: it matches nothing, and goes with everything. */
	stone: Stone | null;
	special: Special | null;
}

/** 64 cells, row by row. A cell is empty only between a clear and the fall after it. */
export type Board = (Piece | null)[];

/** One shape of light on the board, for the screen to draw. */
export type Blast =
	| { shape: 'row' | 'column'; at: number; delay: number }
	| { shape: 'burst'; at: number; radius: number; delay: number }
	| { shape: 'beams'; at: number; targets: number[]; delay: number };

/** A piece that leaves the board. */
export interface Gone {
	piece: Piece;
	at: number;
	/** Milliseconds after the step starts. */
	delay: number;
	/** It flies into this cell, where a special is made. */
	into: number | null;
}

export interface Tally {
	score: number;
	/** How full the moon is, and how much fills it. */
	moon: number;
	moonGoal: number;
}

export type Step =
	| { type: 'clear'; board: Board; gone: Gone[]; made: { piece: Piece; at: number }[]; blasts: Blast[]; points: number; chain: number; bonusSeconds: number; tally: Tally }
	| { type: 'fall'; board: Board; fresh: { id: number; column: number; height: number }[]; moonDrop: boolean; tally: Tally }
	| { type: 'shuffle'; board: Board };
