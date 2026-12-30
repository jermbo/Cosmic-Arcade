// What is under the finger in 3D? A line goes from the eye through the base, cell by cell, to the first thing that it hits.
// All points are in blocks, as on the plan: x to the right, y to the front, z up from the lowest layer.
import { isThing } from './cell.ts';
import { indexOf, isEarth, isInside, LAYERS } from './grid.ts';
import type { Grid } from './grid.ts';
import { dot, formOf } from './orient.ts';
import type { PlacedSolid } from './orient.ts';
import type { Point } from './solids.ts';

export interface Ray {
	from: Point;
	/** The direction. Its length does not matter. */
	way: Point;
}

export interface Hit {
	/** The block, or the earth, that the line hits. */
	index: number;
	/** The free cell in front of the face that was hit. Null when something is there, or when it is off the plot. */
	next: number | null;
	/** The step from the hit cell to the next one: one of its 6 sides. */
	side: Point;
}

const AXES = [0, 1, 2] as const;
const SMALL = 1e-9;

/** `top` is the highest layer on the screen. The layers above it are not there for the finger. */
export function hitOf(grid: Grid, ray: Ray, top = LAYERS - 1): Hit | null {
	const { size } = grid;
	const start = enterBox(ray, [size, size, top + 1]);
	if (!start) return null;
	const cell = AXES.map((axis) => Math.max(0, Math.min([size, size, top + 1][axis] - 1, Math.floor(ray.from[axis] + ray.way[axis] * start.at + Math.sign(ray.way[axis]) * SMALL))));
	let { side } = start;
	while (isInside(size, cell[0], cell[1], cell[2]) && cell[2] <= top) {
		const index = indexOf(size, cell[0], cell[1], cell[2]);
		if (isEarth(grid, index)) return hitAt(grid, index, side);
		if (isThing(grid.cells[index])) {
			const normal = hitForm(grid.cells[index], { from: [ray.from[0] - cell[0], ray.from[1] - cell[1], ray.from[2] - cell[2]], way: ray.way });
			if (normal) return hitAt(grid, index, sideOf(normal));
		}
		const axis = nextAxis(ray, cell);
		const step = Math.sign(ray.way[axis]);
		cell[axis] += step;
		side = AXES.map((other) => (other === axis ? -step : 0)) as unknown as Point;
	}
	return null;
}

/** Where the line meets the floor of a layer. Null when it is off the plot, or behind the eye. */
export function cellOnLayer(size: number, { from, way }: Ray, z: number): number | null {
	const at = (z - from[2]) / way[2];
	if (!(at > 0) || !Number.isFinite(at)) return null;
	const [x, y] = [Math.floor(from[0] + way[0] * at), Math.floor(from[1] + way[1] * at)];
	return isInside(size, x, y, z) ? indexOf(size, x, y, z) : null;
}

/** Where the line goes into the box of the plot. An eye in the box starts right there. */
function enterBox({ from, way }: Ray, ends: number[]): { at: number; side: Point } | null {
	let [enter, leave] = [0, Infinity];
	let side: Point = [0, 0, 1];
	for (const axis of AXES) {
		if (Math.abs(way[axis]) < SMALL) {
			if (from[axis] < 0 || from[axis] > ends[axis]) return null;
			continue;
		}
		const [a, b] = [-from[axis] / way[axis], (ends[axis] - from[axis]) / way[axis]];
		if (Math.min(a, b) > enter) {
			enter = Math.min(a, b);
			side = AXES.map((other) => (other === axis ? -Math.sign(way[axis]) : 0)) as unknown as Point;
		}
		leave = Math.min(leave, Math.max(a, b));
	}
	return enter <= leave ? { at: enter, side } : null;
}

/** The side through which the line leaves a cell. */
function nextAxis({ from, way }: Ray, cell: number[]): 0 | 1 | 2 {
	const distances = AXES.map((axis) => (Math.abs(way[axis]) < SMALL ? Infinity : (cell[axis] + (way[axis] > 0 ? 1 : 0) - from[axis]) / way[axis]));
	return distances.indexOf(Math.min(...distances)) as 0 | 1 | 2;
}

/** The normal of the first face that the line meets. Null when it goes past the shape. */
function hitForm(cell: number, ray: Ray): Point | null {
	const hits = formOf(cell).solids.map((solid) => hitSolid(solid, ray)).filter((hit) => hit !== null);
	return hits.length ? hits.reduce((first, hit) => (hit.at < first.at ? hit : first)).normal : null;
}

function hitSolid({ sides }: PlacedSolid, { from, way }: Ray): { at: number; normal: Point } | null {
	let [enter, leave] = [-Infinity, Infinity];
	let normal: Point | null = null;
	for (const side of sides) {
		const speed = dot(side.normal, way);
		const room = side.reach - dot(side.normal, from);
		if (Math.abs(speed) < SMALL) {
			if (room < 0) return null;
		} else if (speed < 0) {
			if (room / speed > enter) [enter, normal] = [room / speed, side.normal];
		} else leave = Math.min(leave, room / speed);
	}
	return normal && enter <= leave && enter >= 0 ? { at: enter, normal } : null;
}

/** A slope belongs to the side that it faces most. When two are equal, like on a ramp, the top wins. */
function sideOf([x, y, z]: Point): Point {
	const [right, front, up] = [Math.abs(x), Math.abs(y), Math.abs(z)];
	if (up > Math.max(right, front) - 0.01) return [0, 0, Math.sign(z)];
	return right > front ? [Math.sign(x), 0, 0] : [0, Math.sign(y), 0];
}

function hitAt(grid: Grid, index: number, side: Point): Hit {
	const { size } = grid;
	const x = (index % size) + side[0];
	const y = (Math.floor(index / size) % size) + side[1];
	const z = Math.floor(index / (size * size)) + side[2];
	const next = isInside(size, x, y, z) ? indexOf(size, x, y, z) : null;
	const isFree = next !== null && !isThing(grid.cells[next]) && !isEarth(grid, next);
	return { index, next: isFree ? next : null, side };
}

/** The turn that puts the back of a shape against the block that was tapped. Null for a tap on the top or the bottom. */
export function turnToward([x, y]: Point): number | null {
	if (y) return y > 0 ? 0 : 2;
	if (x) return x > 0 ? 3 : 1;
	return null;
}
