// What can the player see from a place? A line from the eyes to a zombie, in small steps through the base.
import { FITTINGS, SHAPES } from '../config/blocks.ts';
import { fittingOf, isBlock, isFitting, shapeOf, turnOf } from './cell.ts';
import { indexOf, isEarth, isInside, spotOf } from './grid.ts';
import type { Grid } from './grid.ts';

/** The eyes of the player and the chest of a zombie, in blocks above the feet. */
/** The cosine of the angle from the middle of the view to its side, about 25 degrees. */
const IN_VIEW = 0.9;
export const EYE_HEIGHT = 1.6;
const CHEST_HEIGHT = 1.1;
const STEP = 0.08;
const PLATE_DEPTH = 0.12;

interface Point {
	x: number;
	y: number;
	z: number;
}

const pointIn = (size: number, feet: number, height: number): Point => {
	const { x, y, z } = spotOf(size, feet);
	return { x: x + 0.5, y: y + 0.5, z: z + height };
};

export function canSee(grid: Grid, player: number, zombie: number): boolean {
	const from = pointIn(grid.size, player, EYE_HEIGHT);
	const to = pointIn(grid.size, zombie, CHEST_HEIGHT);
	const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) / STEP);
	for (let at = 1; at < steps; at++) {
		const part = at / steps;
		if (isClosedAt(grid, from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part, from.z + (to.z - from.z) * part)) return false;
	}
	return true;
}

export function distanceBetween(size: number, a: number, b: number): number {
	const [from, to] = [spotOf(size, a), spotOf(size, b)];
	return Math.hypot(from.x - to.x, from.y - to.y, from.z - to.z);
}

function isClosedAt(grid: Grid, x: number, y: number, z: number): boolean {
	const [column, row, layer] = [Math.floor(x), Math.floor(y), Math.floor(z)];
	if (!isInside(grid.size, column, row, layer)) return false;
	const index = indexOf(grid.size, column, row, layer);
	const cell = grid.cells[index];
	if (isEarth(grid, index)) return true;
	if (isFitting(cell)) return FITTINGS[fittingOf(cell)].path === 'closed';
	return isBlock(cell) && isInShape(cell, x - column, y - row, z - layer);
}

/** True when a point inside the cell is in the block. The numbers go from 0 to 1. */
function isInShape(cell: number, x: number, y: number, z: number): boolean {
	/** How far the point is from the side that the block faces. */
	const fromSide = [y, 1 - x, 1 - y, x][turnOf(cell)];
	switch (SHAPES[shapeOf(cell)].sight) {
		case 'closed':
			return true;
		case 'bars':
			return false;
		case 'half':
			return z < 0.5;
		case 'slope':
			return z < 1 - fromSide;
		case 'plate':
			return fromSide < PLATE_DEPTH;
	}
}

/** The cell to look at so that the most of the others are in view too. Null for an empty list. */
export function bestLook(size: number, player: number, cells: number[]): number | null {
	const from = spotOf(size, player);
	const ways = cells.map((index) => {
		const { x, y, z } = spotOf(size, index);
		const [right, front, up] = [x - from.x, y - from.y, z - from.z];
		const length = Math.hypot(right, front, up) || 1;
		return [right / length, front / length, up / length];
	});
	const inView = ways.map((a) => ways.filter((b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > IN_VIEW).length);
	return cells[inView.indexOf(Math.max(...inView))] ?? null;
}
