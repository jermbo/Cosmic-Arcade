// Every way to change a grid. Each function gives back a new grid and leaves the old one as it is.
import { FITTINGS } from '../config/blocks.ts';
import { DUG, EMPTY, firstMaterial, isBlock, isFitting, isThing, fittingOf, turnOf, withMaterials, withTurn } from './cell.ts';
import { airAt, copyGrid, GROUND, indexOf, isInside, LAYERS } from './grid.ts';
import type { Box, Grid } from './grid.ts';
import { mirrorCell } from './orient.ts';

export interface Brush {
	cell: number;
	/** How many blocks to stack. */
	height: number;
	/** Copies each block to the other side: left and right, front and back. */
	mirrorX: boolean;
	mirrorY: boolean;
}

export interface Rect {
	x0: number;
	y0: number;
	x1: number;
	y1: number;
}

export const rectBetween = (a: { x: number; y: number }, b: { x: number; y: number }): Rect => ({ x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) });

interface Place {
	x: number;
	y: number;
}

/** The place itself and its mirror images. A ramp that faces left faces right on the other side. */
function mirrored(size: number, { x, y }: Place, brush: Brush): (Place & { cell: number })[] {
	const places = [{ x, y, cell: brush.cell }];
	if (brush.mirrorX) places.push({ x: size - 1 - x, y, cell: mirrorCell(brush.cell, 'x') });
	if (brush.mirrorY) for (const place of [...places]) places.push({ x: place.x, y: size - 1 - place.y, cell: mirrorCell(place.cell, 'y') });
	return places;
}

/** A door is two blocks high, so its brush is too. */
function stackHeight(brush: Brush, isErasing: boolean): number {
	return !isErasing && isFitting(brush.cell) ? Math.max(brush.height, FITTINGS[fittingOf(brush.cell)].tall) : brush.height;
}

/** What one stroke of the brush puts in each cell that it covers. */
export function strokeCells(size: number, places: Place[], z: number, brush: Brush, isErasing = false): Map<number, number> {
	const cells = new Map<number, number>();
	const top = Math.min(LAYERS, z + stackHeight(brush, isErasing));
	for (const start of places) {
		for (const { x, y, cell } of mirrored(size, start, brush)) {
			for (let layer = z; layer < top; layer++) {
				const index = indexOf(size, x, y, layer);
				cells.set(index, isErasing ? airAt(size, index) : isThing(cell) ? cell : EMPTY);
			}
		}
	}
	return cells;
}

export function putCells(grid: Grid, cells: ReadonlyMap<number, number>): Grid {
	const next = copyGrid(grid);
	for (const [index, cell] of cells) next.cells[index] = cell;
	return next;
}

export const paint = (grid: Grid, places: Place[], z: number, brush: Brush, isErasing = false): Grid => putCells(grid, strokeCells(grid.size, places, z, brush, isErasing));

export function rectPlaces(rect: Rect, onlyWalls = false): { x: number; y: number }[] {
	const places: { x: number; y: number }[] = [];
	for (let y = rect.y0; y <= rect.y1; y++) {
		for (let x = rect.x0; x <= rect.x1; x++) {
			if (!onlyWalls || x === rect.x0 || x === rect.x1 || y === rect.y0 || y === rect.y1) places.push({ x, y });
		}
	}
	return places;
}

export function copyLayerUp(grid: Grid, z: number): Grid {
	if (z >= LAYERS - 1) return grid;
	const next = copyGrid(grid);
	const layer = grid.size * grid.size;
	for (let index = z * layer; index < (z + 1) * layer; index++) {
		const cell = grid.cells[index];
		// Earth and air do not copy across the ground line, where they mean different things.
		next.cells[index + layer] = isThing(cell) || z !== GROUND - 1 ? cell : airAt(grid.size, index + layer);
	}
	return next;
}

export function clearLayer(grid: Grid, z: number): Grid {
	const next = copyGrid(grid);
	const layer = grid.size * grid.size;
	next.cells.fill(EMPTY, z * layer, (z + 1) * layer);
	return next;
}

export function eraseBox(grid: Grid, box: Box): Grid {
	const next = copyGrid(grid);
	forEachIn(grid.size, box, (index) => {
		if (isThing(grid.cells[index])) next.cells[index] = airAt(grid.size, index);
	});
	return next;
}

/** Changes the materials of each block in a box. `null` keeps what is there. */
export function setMaterials(grid: Grid, box: Box, first: number | null, last: number | null): Grid {
	const next = copyGrid(grid);
	forEachIn(grid.size, box, (index) => {
		const cell = grid.cells[index];
		if (!isBlock(cell)) return;
		const from = first ?? firstMaterial(cell);
		next.cells[index] = withMaterials(cell, from, Math.max(from, last ?? from));
	});
	return next;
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

/** Turns a part to the right by a quarter. */
export function turnPart(part: Part): Part {
	const { width, depth, height } = part;
	const cells = new Array<number>(part.cells.length).fill(EMPTY);
	for (let z = 0; z < height; z++) {
		for (let y = 0; y < depth; y++) {
			for (let x = 0; x < width; x++) {
				const cell = part.cells[(z * depth + y) * width + x];
				cells[(z * width + x) * depth + (depth - 1 - y)] = isThing(cell) ? withTurn(cell, turnOf(cell) + 1) : cell;
			}
		}
	}
	return { ...part, width: depth, depth: width, cells };
}

/** Calls `visit` for each cell of a part that has something in it, at its place on the plot. */
export function forEachPartCell(size: number, part: Part, at: { x: number; y: number; z: number }, visit: (index: number, cell: number) => void) {
	part.cells.forEach((cell, position) => {
		if (cell === EMPTY) return;
		const x = at.x + (position % part.width);
		const y = at.y + (Math.floor(position / part.width) % part.depth);
		const z = at.z + Math.floor(position / (part.width * part.depth));
		if (isInside(size, x, y, z)) visit(indexOf(size, x, y, z), cell);
	});
}

export function putPart(grid: Grid, part: Part, at: { x: number; y: number; z: number }): Grid {
	const next = copyGrid(grid);
	forEachPartCell(grid.size, part, at, (index, cell) => {
		if (cell !== DUG) next.cells[index] = cell;
		else next.cells[index] = airAt(grid.size, index);
	});
	return next;
}

