// The grid: a square plot with layers from deep below the ground to high above it.
// x goes from left to right, y from the back to the front, z from the bottom up.
import { DUG, EMPTY, isBlock, isThing } from './cell.ts';

export const LAYERS = 40;
/** The first layer above the ground. The layers under it start as earth. */
export const GROUND = 8;
export const PLOT_SIZES = [27, 41, 53, 67] as const;
/** For an empty base. */
export const START_SIZE = PLOT_SIZES[1];
/** The sizes of before version 0.4.0. The samples and the ideas are still made on these, and get their extra room at the end. */
export const OLD_PLOT_SIZES = [21, 31, 41, 51] as const;
/** The plot of today for a plot of before: 30% wider. */
export const roomierSize = (oldSize: number): number => PLOT_SIZES[OLD_PLOT_SIZES.findIndex((size) => size >= oldSize)] ?? PLOT_SIZES[3];

export interface Grid {
	size: number;
	cells: Uint32Array;
}

export interface Spot {
	x: number;
	y: number;
	z: number;
}

export interface Box {
	x0: number;
	y0: number;
	z0: number;
	x1: number;
	y1: number;
	z1: number;
}

export const newGrid = (size: number): Grid => ({ size, cells: new Uint32Array(size * size * LAYERS) });
export const copyGrid = (grid: Grid): Grid => ({ size: grid.size, cells: grid.cells.slice() });

export const indexOf = (size: number, x: number, y: number, z: number): number => (z * size + y) * size + x;
export const spotOf = (size: number, index: number): Spot => ({ x: index % size, y: Math.floor(index / size) % size, z: Math.floor(index / (size * size)) });
export const isInside = (size: number, x: number, y: number, z = 0): boolean => x >= 0 && y >= 0 && z >= 0 && x < size && y < size && z < LAYERS;

export const isEarth = (grid: Grid, index: number): boolean => grid.cells[index] === EMPTY && index < GROUND * grid.size * grid.size;
export const isSolid = (grid: Grid, index: number): boolean => isBlock(grid.cells[index]) || isEarth(grid, index);

/** What is left when a block goes: air, or a hole below the ground. */
export const airAt = (size: number, index: number): number => (index < GROUND * size * size ? DUG : EMPTY);

/** The name of a layer for the player: 1 is the first above the ground, -1 the first below it. */
export const layerNumber = (z: number): number => (z >= GROUND ? z - GROUND + 1 : z - GROUND);
export const layerName = (z: number): string => (z >= GROUND ? `${layerNumber(z)}` : `−${GROUND - z}`);

/** The smallest box around everything that is built. Null when there is nothing. */
export function boundsOf(grid: Grid): Box | null {
	const box: Box = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -1, y1: -1, z1: -1 };
	grid.cells.forEach((cell, index) => {
		if (cell === EMPTY) return;
		const { x, y, z } = spotOf(grid.size, index);
		box.x0 = Math.min(box.x0, x);
		box.y0 = Math.min(box.y0, y);
		box.z0 = Math.min(box.z0, z);
		box.x1 = Math.max(box.x1, x);
		box.y1 = Math.max(box.y1, y);
		box.z1 = Math.max(box.z1, z);
	});
	return box.x1 < 0 ? null : box;
}

/** Where a cell goes when its plot gets another size. The middle stays the middle. Null when it falls off. */
export function moveIndex(index: number, from: number, to: number): number | null {
	const { x, y, z } = spotOf(from, index);
	const shift = (to - from) >> 1;
	return isInside(to, x + shift, y + shift) ? indexOf(to, x + shift, y + shift, z) : null;
}

/** Puts a grid in the middle of a plot of another size. `lost` counts what does not fit. */
export function resizeGrid(grid: Grid, size: number): { grid: Grid; lost: number } {
	const next = newGrid(size);
	let lost = 0;
	grid.cells.forEach((cell, index) => {
		if (cell === EMPTY) return;
		const place = moveIndex(index, grid.size, size);
		if (place !== null) next.cells[place] = cell;
		else if (isThing(cell)) lost++;
	});
	return { grid: next, lost };
}
