/** Finds the lines of three or more, and which special each one makes. */
import { ALL_CELLS, cellAt, columnOf, NEIGHBOR_PAIRS, rowOf, swapped } from './grid.ts';
import { SIZE } from './tuning.ts';
import type { Board, Special } from './types.ts';

interface Run {
	cells: number[];
	across: boolean;
}

export interface Match {
	cells: number[];
	makes: Special | null;
	/** Where the special appears. */
	at: number;
}

function runsInLine(board: Board, line: number[], across: boolean): Run[] {
	const runs: Run[] = [];
	let start = 0;
	for (let end = 1; end <= line.length; end++) {
		const stone = board[line[start]]?.stone;
		const continues = end < line.length && stone != null && board[line[end]]?.stone === stone;
		if (continues) continue;
		if (stone != null && end - start >= 3) runs.push({ cells: line.slice(start, end), across });
		start = end;
	}
	return runs;
}

const LINES = Array.from({ length: SIZE }, (_, line) => ({
	row: Array.from({ length: SIZE }, (_, step) => cellAt(line, step)),
	column: Array.from({ length: SIZE }, (_, step) => cellAt(step, line)),
}));

const findRuns = (board: Board): Run[] => LINES.flatMap(({ row, column }) => [...runsInLine(board, row, true), ...runsInLine(board, column, false)]);

/** Joins runs that share a cell: those are the L, T and plus shapes. */
function joinCrossingRuns(runs: Run[]): Run[][] {
	const groups: Run[][] = [];
	for (const run of runs) {
		const touching = groups.filter((group) => group.some((other) => other.cells.some((cell) => run.cells.includes(cell))));
		const joined = [run, ...touching.flat()];
		for (const group of touching) groups.splice(groups.indexOf(group), 1);
		groups.push(joined);
	}
	return groups;
}

function specialFor(group: Run[]): Special | null {
	const longest = group.reduce((best, run) => (run.cells.length > best.cells.length ? run : best));
	if (longest.cells.length >= 5) return 'moonstone';
	if (group.length > 1) return 'supernova';
	if (longest.cells.length === 4) return longest.across ? 'comet-row' : 'comet-column';
	return null;
}

/** The special appears under the player's finger, or else at the crossing or the middle. */
function placeFor(group: Run[], cells: number[], moved: number[]): number {
	const underFinger = moved.find((cell) => cells.includes(cell));
	if (underFinger !== undefined) return underFinger;
	const crossing = cells.find((cell) => group.filter((run) => run.cells.includes(cell)).length > 1);
	return crossing ?? cells[Math.floor(cells.length / 2)];
}

/** `moved` holds the two cells the player just swapped, the finger's end first. */
export function findMatches(board: Board, moved: number[] = []): Match[] {
	return joinCrossingRuns(findRuns(board)).map((group) => {
		const cells = [...new Set(group.flatMap((run) => run.cells))].sort((first, second) => first - second);
		return { cells, makes: specialFor(group), at: placeFor(group, cells, moved) };
	});
}

function matchesAt(board: Board, cell: number): boolean {
	const stone = board[cell]?.stone;
	if (stone == null) return false;
	const lengthAlong = (rowStep: number, columnStep: number) => {
		let length = 1;
		for (const direction of [-1, 1]) {
			let row = rowOf(cell) + rowStep * direction;
			let column = columnOf(cell) + columnStep * direction;
			while (row >= 0 && row < SIZE && column >= 0 && column < SIZE && board[cellAt(row, column)]?.stone === stone) {
				length++;
				row += rowStep * direction;
				column += columnStep * direction;
			}
		}
		return length;
	};
	return lengthAlong(0, 1) >= 3 || lengthAlong(1, 0) >= 3;
}

export const hasMatch = (board: Board) => ALL_CELLS.some((cell) => matchesAt(board, cell));

/** A moonstone goes with anything, and any two specials go together. */
export function isCombo(board: Board, first: number, second: number): boolean {
	const one = board[first]?.special;
	const other = board[second]?.special;
	return one === 'moonstone' || other === 'moonstone' || (one != null && other != null);
}

export function isMove(board: Board, first: number, second: number): boolean {
	if (isCombo(board, first, second)) return true;
	const after = swapped(board, first, second);
	return matchesAt(after, first) || matchesAt(after, second);
}

export const findMoves = (board: Board): [number, number][] => NEIGHBOR_PAIRS.filter(([first, second]) => isMove(board, first, second));
export const hasMove = (board: Board) => NEIGHBOR_PAIRS.some(([first, second]) => isMove(board, first, second));
