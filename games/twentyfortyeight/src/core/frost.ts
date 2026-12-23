/** Frost mode: tiles freeze in place, and joins next to them crack the ice. */
import { biggest } from './board.ts';
import type { Dice } from './rng.ts';
import { FROST } from './tuning.ts';
import type { Board, Join } from './types.ts';

const touches = (a: { row: number; col: number }, b: { row: number; col: number }) => Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;

/** Each join takes one layer of ice off every frozen tile beside it. */
export function crackIce(board: Board, joins: Join[]): { board: Board; cracked: number[] } {
	const cracked: number[] = [];
	const tiles = board.tiles.map((tile) => {
		const hits = tile.ice ? joins.filter((j) => touches(j.tile, tile)).length : 0;
		if (!hits) return tile;
		cracked.push(tile.id);
		return { ...tile, ice: Math.max(0, tile.ice - hits) };
	});
	return { board: { ...board, tiles }, cracked };
}

/** Freezes one tile. The biggest tile is safe, and so is a board that has enough ice. */
export function freezeOne(board: Board, moves: number, dice: Dice): { board: Board; froze: number | null } {
	if (board.tiles.filter((t) => t.ice).length >= FROST.most) return { board, froze: null };
	const top = biggest(board);
	const choices = board.tiles.filter((t) => !t.ice && t.value < top);
	if (!choices.length) return { board, froze: null };
	const chosen = dice.pick(choices);
	const { ice } = FROST.layers.find((l) => moves < l.upToMove)!;
	return { board: { ...board, tiles: board.tiles.map((t) => (t.id === chosen.id ? { ...t, ice } : t)) }, froze: chosen.id };
}
