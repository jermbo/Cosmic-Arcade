/** Cell numbers, rows and columns. */
import { SIZE } from './tuning.ts';
import type { Board } from './types.ts';

export const CELLS = SIZE * SIZE;
export const rowOf = (cell: number) => Math.floor(cell / SIZE);
export const columnOf = (cell: number) => cell % SIZE;
export const cellAt = (row: number, column: number) => row * SIZE + column;
export const inside = (row: number, column: number) => row >= 0 && row < SIZE && column >= 0 && column < SIZE;

export const areNeighbors = (first: number, second: number) => Math.abs(rowOf(first) - rowOf(second)) + Math.abs(columnOf(first) - columnOf(second)) === 1;

/** Steps between two cells, counting a slant as one step. */
export const distance = (first: number, second: number) => Math.max(Math.abs(rowOf(first) - rowOf(second)), Math.abs(columnOf(first) - columnOf(second)));

export const ALL_CELLS = Array.from({ length: CELLS }, (_, cell) => cell);
export const rowCells = (row: number) => ALL_CELLS.filter((cell) => rowOf(cell) === row);
export const columnCells = (column: number) => ALL_CELLS.filter((cell) => columnOf(cell) === column);
export const cellsWithin = (center: number, radius: number) => ALL_CELLS.filter((cell) => distance(cell, center) <= radius);

/** Every pair of neighbors, once each. */
export const NEIGHBOR_PAIRS: [number, number][] = ALL_CELLS.flatMap((cell) => {
	const pairs: [number, number][] = [];
	if (inside(rowOf(cell), columnOf(cell) + 1)) pairs.push([cell, cell + 1]);
	if (inside(rowOf(cell) + 1, columnOf(cell))) pairs.push([cell, cell + SIZE]);
	return pairs;
});

export function swapped(board: Board, first: number, second: number): Board {
	const next = [...board];
	[next[first], next[second]] = [next[second], next[first]];
	return next;
}
