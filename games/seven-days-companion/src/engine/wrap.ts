// Puts plates around a pillar. It stays slim to look at, but a zombie has to break much more.
import { PLATE } from '../config/blocks.ts';
import { block, isBlock, isThing, shapeOf } from './cell.ts';
import { copyGrid, isEarth, isInside, LAYERS, spotOf } from './grid.ts';
import type { Grid } from './grid.ts';
import { isLow } from './orient.ts';

/** A larger group is a wall. Then only the tapped column gets plates. */
const MAX_COLUMNS = 9;
/** Where a pillar has this many neighbors that are not part of it, a floor starts. Plates stop there, or zombies could step on them. */
const FLOOR_SIDES = 2;

/** The plate stands in the cell next to the pillar, against the side that touches it: back, right, front, left. */
const SIDES = [
	{ dx: 0, dy: -1, turn: 2 },
	{ dx: 1, dy: 0, turn: 3 },
	{ dx: 0, dy: 1, turn: 0 },
	{ dx: -1, dy: 0, turn: 1 },
];

const isPlate = (cell: number): boolean => isBlock(cell) && shapeOf(cell) === PLATE;
/** Zombies walk on ramps and other low shapes, so plates next to one would block the path. */
const isCore = (cell: number): boolean => isBlock(cell) && !isPlate(cell) && !isLow(cell);

/** `plates` is 0 when nothing here can get a plate. */
export function wrapPillar(grid: Grid, index: number, material: number, later = material): { grid: Grid; plates: number } {
	if (!isCore(grid.cells[index])) return { grid, plates: 0 };
	const layer = grid.size * grid.size;
	const columns = columnsOf(grid, index);
	const start = spotOf(grid.size, index).z;
	const next = copyGrid(grid);
	let plates = 0;

	const wrapLayer = (z: number): boolean => {
		const cells = columns.map((column) => z * layer + column);
		if (!cells.every((cell) => isCore(grid.cells[cell])) || (z !== start && cells.some((cell) => neighborsOf(grid, cell, cells) >= FLOOR_SIDES))) return false;
		for (const cell of cells) {
			const { x, y } = spotOf(grid.size, cell);
			for (const { dx, dy, turn } of SIDES) {
				const side = cell + dy * grid.size + dx;
				if (!isInside(grid.size, x + dx, y + dy) || isThing(next.cells[side]) || isEarth(grid, side)) continue;
				next.cells[side] = block(material, PLATE, turn, later);
				plates++;
			}
		}
		return true;
	};
	for (let z = start; z < LAYERS && wrapLayer(z); z++);
	for (let z = start - 1; z >= 0 && wrapLayer(z); z--);
	return { grid: plates ? next : grid, plates };
}

/** The columns of the pillar: all blocks that touch each other in the tapped layer. */
function columnsOf(grid: Grid, index: number): number[] {
	const layer = grid.size * grid.size;
	const found = [index];
	for (const cell of found) {
		const { x, y } = spotOf(grid.size, cell);
		for (const { dx, dy } of SIDES) {
			const side = cell + dy * grid.size + dx;
			if (isInside(grid.size, x + dx, y + dy) && isCore(grid.cells[side]) && !found.includes(side)) found.push(side);
		}
		if (found.length > MAX_COLUMNS) return [index % layer];
	}
	return found.map((cell) => cell % layer);
}

/** How many blocks next to this one are not part of the pillar. */
function neighborsOf(grid: Grid, index: number, pillar: number[]): number {
	const { x, y } = spotOf(grid.size, index);
	return SIDES.filter(({ dx, dy }) => {
		const side = index + dy * grid.size + dx;
		return isInside(grid.size, x + dx, y + dy) && isCore(grid.cells[side]) && !pillar.includes(side);
	}).length;
}
