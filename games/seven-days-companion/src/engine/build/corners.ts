// Ramps and stairs that meet at a right angle turn into corner pieces by themselves.
import { RAMP } from '../../config/blocks.ts';
import { block, firstMaterial, isBlock, lastMaterial, shapeOf, tiltOf, turnOf } from '../cell.ts';
import { indexOf, isInside, spotOf } from '../grid.ts';
import type { Grid } from '../grid.ts';
import { WAYS } from './lane.ts';
import { shapeId } from './recipe.ts';

const STAIRS = shapeId('stairs');
/** Which straight shape turns into which corner. */
const CORNERS = new Map([[RAMP, { outer: shapeId('ramp-corner'), inner: shapeId('ramp-inner') }], [STAIRS, { outer: shapeId('stairs-corner'), inner: shapeId('stairs-inner') }]]);

/** Ramps and stairs that meet at a right angle make a corner. Gives the cells that change. */
export function joinCorners(grid: Grid, touched: Iterable<number>): Map<number, number> {
	const { size } = grid;
	const near = new Set<number>();
	for (const index of touched) {
		const { x, y, z } = spotOf(size, index);
		near.add(index);
		for (const [dx, dy] of WAYS) if (isInside(size, x + dx, y + dy)) near.add(indexOf(size, x + dx, y + dy, z));
	}
	const changes = new Map<number, number>();
	for (const index of near) {
		const cell = grid.cells[index];
		const corner = isBlock(cell) && tiltOf(cell) === 0 && CORNERS.get(shapeOf(cell));
		if (!corner) continue;
		const { x, y, z } = spotOf(size, index);
		/** The way that a straight ramp of the same kind goes up, next to this one. */
		const upAt = (turn: number): number | null => {
			const [dx, dy] = WAYS[turn % 4];
			if (!isInside(size, x + dx, y + dy)) return null;
			const other = grid.cells[indexOf(size, x + dx, y + dy, z)];
			return isBlock(other) && tiltOf(other) === 0 && shapeOf(other) === shapeOf(cell) ? turnOf(other) : null;
		};
		const up = turnOf(cell);
		const isAcross = (other: number | null): other is 0 | 1 | 2 | 3 => other !== null && (other + up) % 2 === 1;
		const [ahead, behind] = [upAt(up), upAt((up + 2) % 4)];
		const change = (shape: number, other: number) => changes.set(index, withTurnAndShape(cell, shape, (up + 1) % 4 === other ? other : up));
		if (isAcross(ahead) && upAt((ahead + 2) % 4) !== up) change(corner.outer, ahead);
		else if (isAcross(behind) && upAt(behind) !== up) change(corner.inner, behind);
	}
	return changes;
}

/** A corner is high between its own side and the side to the left of it. */
const withTurnAndShape = (cell: number, shape: number, turn: number): number => block(firstMaterial(cell), shape, turn, lastMaterial(cell));
