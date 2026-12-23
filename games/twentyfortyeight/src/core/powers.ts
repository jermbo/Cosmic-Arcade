/** Wild mode: big joins earn powers. Each one is used on a tile. */
import type { Dice } from './rng.ts';
import { POWERS } from './tuning.ts';
import type { Board, Game, Join, PowerId, Tile } from './types.ts';

type Hand = NonNullable<Game['powers']>;

/** Gives one power for each big join, while there is room in the hand. */
export function earnPowers(powers: Hand, joins: Join[], dice: Dice): { powers: Hand; gained: PowerId[] } {
	const hand = [...powers.hand];
	let bag = [...powers.bag];
	const gained: PowerId[] = [];
	for (const join of joins) {
		if (join.tile.value < POWERS.earnAt || hand.length >= POWERS.hand) continue;
		if (!bag.length) bag = dice.shuffle(POWERS.bag);
		const power = bag.pop()!;
		hand.push(power);
		gained.push(power);
	}
	return { powers: { hand, bag }, gained };
}

const sameNumber = (board: Board, tile: Tile) => board.tiles.filter((t) => !t.wild && t.value === tile.value);

/** Can this power be used on this tile? */
export function canUse(power: PowerId, board: Board, tile: Tile): boolean {
	if (power === 'wild') return !tile.wild && board.tiles.length > 1;
	if (power === 'bubble') return board.tiles.length > 1;
	return !tile.wild && sameNumber(board, tile).length > 1;
}

export interface PowerResult {
	board: Board;
	/** Tiles that leave the board. The magnet pulls them to `to` first. */
	gone: number[];
	made: Tile | null;
	points: number;
}

/** Uses a power on a tile. */
export function applyPower(power: PowerId, board: Board, tile: Tile, newId: number): PowerResult {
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
