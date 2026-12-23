/** One board: sliding, joining and finding room. No mode rules here. */
import type { Board, Dir, Join, Slide, Tile } from './types.ts';

export const DIRS: Dir[] = ['up', 'down', 'left', 'right'];

/** What two tiles make together, or 0 when they don't join. */
export function joinValue(a: Tile, b: Tile): number {
	if (a.ice || b.ice) return 0;
	if (a.wild && b.wild) return 0;
	if (a.wild) return b.value * 2;
	if (b.wild) return a.value * 2;
	return a.value === b.value ? a.value * 2 : 0;
}

/** The cells of one line, starting at the edge the tiles slide to. */
function lineCells(board: Board, dir: Dir, line: number): { row: number; col: number }[] {
	const across = dir === 'left' || dir === 'right';
	const length = across ? board.cols : board.rows;
	const fromEnd = dir === 'right' || dir === 'down';
	return Array.from({ length }, (_, i) => {
		const at = fromEnd ? length - 1 - i : i;
		return across ? { row: line, col: at } : { row: at, col: line };
	});
}

export const tileAt = (board: Board, row: number, col: number) => board.tiles.find((t) => t.row === row && t.col === col);

export interface SlideResult {
	board: Board;
	slides: Slide[];
	joins: Join[];
	changed: boolean;
	nextId: number;
}

/**
 * Slides every tile as far as it goes. Two equal tiles that meet join once.
 * A frozen tile stays where it is, like a wall.
 */
export function slideBoard(board: Board, dir: Dir, nextId: number): SlideResult {
	const slides: Slide[] = [];
	const joins: Join[] = [];
	const lines = dir === 'left' || dir === 'right' ? board.rows : board.cols;

	for (let line = 0; line < lines; line++) {
		const cells = lineCells(board, dir, line);
		let free = 0;
		let waiting: Tile | null = null;
		cells.forEach((cell, index) => {
			const tile = tileAt(board, cell.row, cell.col);
			if (!tile) return;
			if (tile.ice) {
				free = index + 1;
				waiting = null;
				return;
			}
			const value = waiting ? joinValue(waiting, tile) : 0;
			if (waiting && value) {
				const spot = cells[free - 1];
				slides.push({ id: tile.id, ...spot });
				joins.push({ from: [waiting.id, tile.id], tile: { id: nextId++, ...spot, value, wild: false, ice: 0 } });
				waiting = null;
				return;
			}
			slides.push({ id: tile.id, ...cells[free] });
			waiting = tile;
			free++;
		});
	}

	const spots = new Map(slides.map((s) => [s.id, s]));
	const used = new Set(joins.flatMap((j) => j.from));
	const kept = board.tiles.filter((t) => !used.has(t.id)).map((t) => ({ ...t, ...spots.get(t.id) }));
	const changed = joins.length > 0 || board.tiles.some((t) => {
		const spot = spots.get(t.id);
		return spot !== undefined && (spot.row !== t.row || spot.col !== t.col);
	});
	return { board: { ...board, tiles: [...kept, ...joins.map((j) => j.tile)] }, slides, joins, changed, nextId };
}

export const canSlide = (board: Board) => DIRS.some((dir) => slideBoard(board, dir, 0).changed);

export function emptyCells(board: Board): { row: number; col: number }[] {
	const taken = new Set(board.tiles.map((t) => t.row * board.cols + t.col));
	return Array.from({ length: board.rows * board.cols }, (_, i) => i)
		.filter((i) => !taken.has(i))
		.map((i) => ({ row: Math.floor(i / board.cols), col: i % board.cols }));
}

export const biggest = (board: Board) => Math.max(0, ...board.tiles.map((t) => t.value));

/** Adds a row or a column on one side. */
export function growBoard(board: Board, side: Dir): Board {
	const upDown = side === 'up' || side === 'down';
	return {
		rows: board.rows + (upDown ? 1 : 0),
		cols: board.cols + (upDown ? 0 : 1),
		tiles: board.tiles.map((t) => ({ ...t, row: t.row + (side === 'up' ? 1 : 0), col: t.col + (side === 'left' ? 1 : 0) })),
	};
}
