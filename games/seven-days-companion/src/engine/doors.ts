// Doors and hatches for a person who walks: which cells belong to one door, and which door is in the way.
import { BODY } from '../config/body.ts';
import { DOOR, HATCH } from '../config/blocks.ts';
import type { Body, Wish } from './body.ts';
import { fittingOf, isFitting } from './cell.ts';
import { indexOf, isInside, spotOf } from './grid.ts';
import type { Grid } from './grid.ts';

const isKind = (cell: number, kind: number) => isFitting(cell) && fittingOf(cell) === kind;
export const isDoor = (cell: number): boolean => isKind(cell, DOOR);
export const isHatch = (cell: number): boolean => isKind(cell, HATCH);

/** How far in front of the body a door opens, and how far away it closes again. */
const PUSH = 0.45;
const CLOSES_AT = 1.7;

/** All cells of the door in this cell, from its lowest one. A hatch has one. */
export function doorCells(grid: Grid, index: number): number[] {
	const layer = grid.size * grid.size;
	if (!isDoor(grid.cells[index])) return isHatch(grid.cells[index]) ? [index] : [];
	let low = index;
	while (low >= layer && isDoor(grid.cells[low - layer])) low -= layer;
	const cells: number[] = [];
	for (let at = low; isDoor(grid.cells[at]); at += layer) cells.push(at);
	return cells;
}

/** The doors that the body pushes open now, and the hatch above it on a ladder. */
export function pushedBy(grid: Grid, { x, y, z, state }: Body, wish: Wish): number[] {
	const { size, cells } = grid;
	const found: number[] = [];
	const look = (px: number, py: number, pz: number, isWanted: (cell: number) => boolean) => {
		const [column, row, layer] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
		if (!isInside(size, column, row, layer)) return;
		const index = indexOf(size, column, row, layer);
		if (isWanted(cells[index])) found.push(index);
	};
	const length = Math.hypot(wish.x, wish.y);
	if (length > 0.1) {
		const [dx, dy] = [(wish.x / length) * (BODY.radius + PUSH), (wish.y / length) * (BODY.radius + PUSH)];
		for (const height of [0.3, 1.3]) look(x + dx, y + dy, z + height, isDoor);
		if (state === 'ladder') look(x, y, z + BODY.height + PUSH, isHatch);
	}
	return found;
}

/** True when a door can close again: the body is far enough away. */
export function isAwayFrom(size: number, { x, y, z }: Body, index: number): boolean {
	const door = spotOf(size, index);
	const up = Math.max(0, door.z - (z + BODY.height), z - (door.z + 1));
	return Math.hypot(door.x + 0.5 - x, door.y + 0.5 - y, up) > CLOSES_AT;
}

/** True when the body stands in this cell, so a door cannot close there. */
export function isInCell(size: number, { x, y, z }: Body, index: number): boolean {
	const cell = spotOf(size, index);
	const room = BODY.radius + 0.5;
	return Math.abs(cell.x + 0.5 - x) < room && Math.abs(cell.y + 0.5 - y) < room && z < cell.z + 1 && z + BODY.height > cell.z;
}
