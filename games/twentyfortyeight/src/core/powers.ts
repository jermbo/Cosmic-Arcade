/** Wild mode: big joins earn powers. Each one is used on a tile, and a swap on two. */
import type { Dice } from './rng.ts';
import { POWERS } from './tuning.ts';
import type { Board, Game, Join, PowerId, Tile } from './types.ts';

type Hand = NonNullable<Game['powers']>;

/** How many powers fit in the hand, from the biggest tile made in this game. */
export const slotsFor = (top: number) => POWERS.slots + (top >= POWERS.extraSlotAt ? 1 : 0);

/** Gives one power for each big join, while there is room in the hand. */
export function earnPowers(powers: Hand, joins: Join[], slots: number, dice: Dice): { powers: Hand; gained: PowerId[] } {
	const hand = [...powers.hand];
	let bag = [...powers.bag];
	const gained: PowerId[] = [];
	for (const join of joins) {
		if (join.tile.value < POWERS.earnAt || hand.length >= slots) continue;
		if (!bag.length) bag = dice.shuffle(POWERS.bag);
		const power = bag.pop()!;
		hand.push(power);
		gained.push(power);
	}
	return { powers: { hand, bag }, gained };
}

const sameNumber = (board: Board, tile: Tile) => board.tiles.filter((t) => !t.wild && t.value === tile.value);

/** Two tiles can trade places when that changes the board. */
export const canSwap = (a: Tile, b: Tile) => a.id !== b.id && (a.wild !== b.wild || a.value !== b.value);

/** Can this power be used on this tile? For a swap: can this be the first of the two? */
export function canUse(power: PowerId, board: Board, tile: Tile): boolean {
	if (power === 'wild') return !tile.wild && board.tiles.length > 1;
	if (power === 'bubble') return board.tiles.length > 1;
	if (power === 'swap') return board.tiles.some((t) => canSwap(tile, t));
	return !tile.wild && sameNumber(board, tile).length > 1;
}

export interface PowerResult {
	board: Board;
	/** Tiles that leave the board. The magnet pulls them to `to` first. */
	gone: number[];
	made: Tile | null;
	points: number;
}

/** Two tiles trade places. */
export function swapTiles(board: Board, a: Tile, b: Tile): PowerResult {
	const tiles = board.tiles.map((t) => {
		if (t.id === a.id) return { ...t, row: b.row, col: b.col };
		if (t.id === b.id) return { ...t, row: a.row, col: a.col };
		return t;
	});
	return { board: { ...board, tiles }, gone: [], made: null, points: 0 };
}

/** Uses a power on one tile. */
export function applyPower(power: Exclude<PowerId, 'swap'>, board: Board, tile: Tile, newId: number): PowerResult {
	if (power === 'bubble') {
		return { board: { ...board, tiles: board.tiles.filter((t) => t.id !== tile.id) }, gone: [tile.id], made: null, points: 0 };
	}
	if (power === 'wild') {
		const made: Tile = { ...tile, id: newId, value: 0, wild: true };
		return { board: { ...board, tiles: [...board.tiles.filter((t) => t.id !== tile.id), made] }, gone: [tile.id], made, points: 0 };
	}
	// The magnet joins 2, 4 or 8 equal tiles into the one you tapped. A tile that is left over stays.
	const others = sameNumber(board, tile).filter((t) => t.id !== tile.id);
	const doublings = Math.floor(Math.log2(others.length + 1));
	const gone = [tile, ...others.slice(0, 2 ** doublings - 1)].map((t) => t.id);
	const made: Tile = { ...tile, id: newId, value: tile.value * 2 ** doublings };
	return { board: { ...board, tiles: [...board.tiles.filter((t) => !gone.includes(t.id)), made] }, gone, made, points: made.value };
}
