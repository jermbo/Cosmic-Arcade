// Boxes of blocks: drawn along the face that the drag starts on, and pulled bigger by their arrows.
import type { Ray } from '../aim.ts';
import { isThing } from '../cell.ts';
import { GROUND, indexOf, LAYERS } from '../grid.ts';
import type { Box, Grid, Spot } from '../grid.ts';
import type { Point } from '../solids.ts';

export type Axis = 0 | 1 | 2;
export type Face = keyof Box;

export const FACES: { face: Face; axis: Axis; way: 1 | -1 }[] = [
	{ face: 'x0', axis: 0, way: -1 },
	{ face: 'x1', axis: 0, way: 1 },
	{ face: 'y0', axis: 1, way: -1 },
	{ face: 'y1', axis: 1, way: 1 },
	{ face: 'z0', axis: 2, way: -1 },
	{ face: 'z1', axis: 2, way: 1 },
];

export const axisOf = (side: Point): Axis => side.findIndex((part) => part !== 0) as Axis;
const pointOf = ({ x, y, z }: Spot): Point => [x, y, z];
export const boxOf = (spot: Spot): Box => boxBetween(spot, spot);

export function boxBetween(a: Spot, b: Spot): Box {
	return { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), z0: Math.min(a.z, b.z), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y), z1: Math.max(a.z, b.z) };
}

export const sizeOf = ({ x0, y0, z0, x1, y1, z1 }: Box): Point => [x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1];

/** The cell under the finger, on the flat sheet that goes through `start`. Null when the line does not meet it. */
export function cellOnSheet(size: number, { from, way }: Ray, start: Spot, side: Point): Spot | null {
	const axis = axisOf(side);
	const at = (pointOf(start)[axis] + (side[axis] > 0 ? 0 : 1) - from[axis]) / way[axis];
	if (!(at > 0) || !Number.isFinite(at)) return null;
	const spot = [0, 1, 2].map((other) => (other === axis ? pointOf(start)[axis] : Math.floor(from[other] + way[other] * at)));
	const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
	return { x: clamp(spot[0], 0, size - 1), y: clamp(spot[1], 0, size - 1), z: clamp(spot[2], start.z >= GROUND ? GROUND : 0, LAYERS - 1) };
}

export function thingsIn(grid: Grid, box: Box): number[] {
	const found: number[] = [];
	for (let z = box.z0; z <= box.z1; z++) for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) {
		const index = indexOf(grid.size, x, y, z);
		if (isThing(grid.cells[index])) found.push(index);
	}
	return found;
}

