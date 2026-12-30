// What can the player see from a place? A line from the eyes to a zombie, in small steps through the base.
import { FITTINGS, SHAPES } from '../config/blocks.ts';
import { BODY } from '../config/body.ts';
import { fittingOf, isBlock, isFitting, shapeOf } from './cell.ts';
import { indexOf, isEarth, isInside, spotOf } from './grid.ts';
import type { Grid } from './grid.ts';
import { isInForm } from './orient.ts';

/** The cosine of the angle from the middle of the view to its side, about 25 degrees. */
const IN_VIEW = 0.9;
/** The eyes of the player and the chest of a zombie, in blocks above the feet. */
export const EYE_HEIGHT = BODY.height - BODY.brow;
const CHEST_HEIGHT = 1.1;
const STEP = 0.08;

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
	return isBlock(cell) && !SHAPES[shapeOf(cell)].isOpen && isInForm(cell, [x - column, y - row, z - layer]);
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
