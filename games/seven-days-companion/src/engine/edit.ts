// Pieces of a grid: the places in a rectangle, and a piece that can be put down again.
import type { Rect } from './build/area.ts';
import { EMPTY, isThing, turnOf, withTurn } from './cell.ts';
import { indexOf } from './grid.ts';
import type { Box, Grid } from './grid.ts';

export function rectPlaces(rect: Rect, onlyWalls = false): { x: number; y: number }[] {
	const places: { x: number; y: number }[] = [];
	for (let y = rect.y0; y <= rect.y1; y++) {
		for (let x = rect.x0; x <= rect.x1; x++) {
			if (!onlyWalls || x === rect.x0 || x === rect.x1 || y === rect.y0 || y === rect.y1) places.push({ x, y });
		}
	}
	return places;
}

function forEachIn(size: number, box: Box, visit: (index: number) => void) {
	for (let z = box.z0; z <= box.z1; z++) for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) visit(indexOf(size, x, y, z));
}

/** A piece of a base that can be put down again, here or in another design. */
export interface Part {
	name: string;
	width: number;
	depth: number;
	height: number;
	cells: number[];
}

export function cutPart(grid: Grid, box: Box, name: string): Part {
	const cells: number[] = [];
	forEachIn(grid.size, box, (index) => cells.push(grid.cells[index]));
	return { name, width: box.x1 - box.x0 + 1, depth: box.y1 - box.y0 + 1, height: box.z1 - box.z0 + 1, cells };
}

const turnCell = (cell: number): number => (isThing(cell) ? withTurn(cell, turnOf(cell) + 1) : cell);

/** Turns a part to the right by a quarter. `change` turns what is in each cell. */
export function turnPart(part: Part, change = turnCell): Part {
	const { width, depth, height } = part;
	const cells = new Array<number>(part.cells.length).fill(EMPTY);
	for (let z = 0; z < height; z++) {
		for (let y = 0; y < depth; y++) {
			for (let x = 0; x < width; x++) {
				cells[(z * width + x) * depth + (depth - 1 - y)] = change(part.cells[(z * depth + y) * width + x]);
			}
		}
	}
	return { ...part, width: depth, depth: width, cells };
}
