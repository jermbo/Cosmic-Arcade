/** The shapes of a game. Everything is plain data, so a game saves as JSON. */

export type Dir = 'up' | 'down' | 'left' | 'right';
export type ModeId = 'classic' | 'orders' | 'grow' | 'frost' | 'twins' | 'wild';
export type PowerId = 'wild' | 'bubble' | 'magnet' | 'swap';

export interface Tile {
	id: number;
	row: number;
	col: number;
	value: number;
	/** A wild tile joins with any number. */
	wild: boolean;
	/** A tile with ice can't move or join. Each join next to it takes one layer off. */
	ice: number;
}

export interface Board {
	rows: number;
	cols: number;
	/** Always in order of id, so the screen never has to shuffle its elements. */
	tiles: Tile[];
}

export interface Order {
	id: number;
	value: number;
	coins: number;
}

export interface Game {
	mode: ModeId;
	boards: Board[];
	score: number;
	moves: number;
	/** The biggest tile made in this game. */
	top: number;
	/** True once the player has seen the 2048 party. */
	partied: boolean;
	/** The random state. It is part of the game, so an undo can't reroll the next tile. */
	rng: number;
	nextId: number;
	/** Orders mode. */
	orders: { open: Order[]; filled: number; coins: number } | null;
	/** Grow mode: goals reached, and whether the player must pick a side now. */
	grow: { step: number; picking: boolean } | null;
	/** Frost mode: moves until the next tile freezes. */
	frost: { in: number } | null;
	/** Wild mode: the powers in hand, and the ones still to come. */
	powers: { hand: PowerId[]; bag: PowerId[] } | null;
	undosLeft: number;
	/** Earlier states, newest last. */
	past: Moment[];
}

/** A game without its own history. */
export type Moment = Omit<Game, 'past' | 'undosLeft'>;

export interface Slide {
	id: number;
	row: number;
	col: number;
}

export interface Join {
	/** The two tiles that went in. */
	from: [number, number];
	/** The tile that came out. */
	tile: Tile;
}

/** What happened in one move, so the screen and the sound can show it. */
export interface Step {
	slides: Slide[];
	joins: Join[];
	spawned: number[];
	/** Tiles that lost ice, and the tile that just froze. */
	cracked: number[];
	froze: number | null;
	gained: PowerId[];
	/** Twins: both boards joined in the same move. */
	inStep: boolean;
}
