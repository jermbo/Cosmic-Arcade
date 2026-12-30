// How a block lies in its cell: which of its 6 sides is up, and then a quarter turn. That makes 24 ways.
import { FITTINGS, SHAPES } from '../config/blocks.ts';
import { block, fittingOf, isBlock, isFitting, shapeOf, TILT_COUNT, tiltOf, turnOf, withTilt, withTurn } from './cell.ts';
import type { Tilt, Turn } from './cell.ts';
import { solidsOf } from './solids.ts';
import type { Face, Point, Solid } from './solids.ts';

/** By tilt: where a direction [right, front, up] goes, and how the player calls it. */
const TILTS: { name: string; move: (point: Point) => Point }[] = [
	{ name: '', move: (point) => point },
	{ name: 'on its back', move: ([x, y, z]) => [x, -z, y] },
	{ name: 'upside down', move: ([x, y, z]) => [-x, y, -z] },
	{ name: 'on its front', move: ([x, y, z]) => [x, z, -y] },
	{ name: 'on its left side', move: ([x, y, z]) => [-z, y, x] },
	{ name: 'on its right side', move: ([x, y, z]) => [z, y, -x] },
];

const quarterTurn = ([x, y, z]: Point): Point => [-y, x, z];

/** Turns a direction. The middle of the cell stays where it is. */
export function orient(direction: Point, tilt: number, turn: number): Point {
	let point = TILTS[tilt].move(direction);
	for (let step = 0; step < turn; step++) point = quarterTurn(point);
	return point;
}

const MIDDLE = 0.5;
const orientInCell = ([x, y, z]: Point, tilt: number, turn: number): Point => {
	const [right, front, up] = orient([x - MIDDLE, y - MIDDLE, z - MIDDLE], tilt, turn);
	return [right + MIDDLE, front + MIDDLE, up + MIDDLE];
};

/** The flat side of a solid. A point is behind it when `normal · point` is not more than `reach`. */
export interface Side extends Face {
	normal: Point;
	reach: number;
}

export interface PlacedSolid {
	sides: Side[];
	shade: number;
}

/** What stands in a cell, turned as the player placed it. */
export interface Form {
	solids: PlacedSolid[];
	/** Two forms that look the same have the same text. */
	key: string;
}

export const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function middleOf(points: Point[]): Point {
	const sum = points.reduce<Point>((total, point) => [total[0] + point[0], total[1] + point[1], total[2] + point[2]], [0, 0, 0]);
	return [sum[0] / points.length, sum[1] / points.length, sum[2] / points.length];
}

/** Finds the normal of each face. It points out of the solid, whatever the order of the points is. */
export function placeSolid({ faces, shade }: Solid, tilt = 0, turn = 0): PlacedSolid {
	const placed = faces.map((face) => ({ ...face, points: face.points.map((point) => orientInCell(point, tilt, turn)) }));
	const middle = middleOf(placed.flatMap((face) => face.points));
	const sides = placed.map((face): Side => {
		const across = cross(minus(face.points[1], face.points[0]), minus(face.points[2], face.points[0]));
		const length = Math.hypot(...across) * (dot(across, minus(face.points[0], middle)) < 0 ? -1 : 1);
		const normal: Point = [across[0] / length, across[1] / length, across[2] / length];
		return { ...face, normal, reach: dot(normal, face.points[0]) };
	});
	return { sides, shade };
}

/** `x` may be -0, which would be another text than 0. */
const rounded = (x: number): string => (Math.round(x * 1000) / 1000 + 0).toString();

function keyOf(solids: { sides: { points: Point[] }[] }[]): string {
	return solids
		.map(({ sides }) => [...new Set(sides.flatMap((side) => side.points.map((point) => point.map(rounded).join())))].sort().join(' '))
		.sort()
		.join('|');
}

const forms = new Map<number, Form>();

/** Only what the form needs: two blocks of other materials have the same form. */
const formKind = (cell: number): number => (isBlock(cell) ? block(0, shapeOf(cell), turnOf(cell), 0, tiltOf(cell)) : cell);

export function formOf(cell: number): Form {
	const kind = formKind(cell);
	let form = forms.get(kind);
	if (!form) {
		const solids = solidsOf(kind).map((solid) => placeSolid(solid, tiltOf(kind), turnOf(kind)));
		form = { solids, key: keyOf(solids) };
		forms.set(kind, form);
	}
	return form;
}

/** A point on a side is in the solid, so there is no gap at the cut between two of them. */
const ON_SIDE = 1e-6;

/** True when a point of the cell, from 0 to 1 on each side, is in the block. */
export const isInForm = (cell: number, point: Point): boolean => formOf(cell).solids.some(({ sides }) => sides.every(({ normal, reach }) => dot(normal, point) <= reach + ON_SIDE));

const TURNS: Turn[] = [0, 1, 2, 3];
const ALL_TILTS = Array.from({ length: TILT_COUNT }, (_, tilt) => tilt as Tilt);

const tiltsByShape = new Map<number, Tilt[]>();

/** The tilts that make a form that no turn of another tilt makes. A block has 1, a ramp corner has more. */
export function tiltsOf(shape: number): Tilt[] {
	let tilts = tiltsByShape.get(shape);
	if (!tilts) {
		const known = new Set<string>();
		tilts = ALL_TILTS.filter((tilt) => {
			const keys = TURNS.map((turn) => formOf(block(0, shape, turn, 0, tilt)).key);
			const isNew = !known.has(keys[0]);
			for (const key of keys) known.add(key);
			return isNew;
		});
		tiltsByShape.set(shape, tilts);
	}
	return tilts;
}

/** Empty for a block that stands upright, or that looks the same in all ways. */
export const tiltName = (cell: number): string => (isBlock(cell) && tiltsOf(shapeOf(cell)).length > 1 ? TILTS[tiltOf(cell)].name : '');

export type MirrorAxis = 'x' | 'y';
const mirrors = new Map<string, { tilt: number; turn: number }>();

/** The same block as in a mirror: left and right (x), or front and back (y). */
export function mirrorCell(cell: number, axis: MirrorAxis): number {
	const turn = turnOf(cell);
	const plainTurn = (axis === 'x' ? 4 - turn : 6 - turn) % 4;
	if (!isBlock(cell)) return withTurn(cell, plainTurn);
	const kind = formKind(cell);
	const known = `${axis}${kind}`;
	let way = mirrors.get(known);
	if (!way) {
		way = findMirror(kind, axis, plainTurn);
		mirrors.set(known, way);
	}
	return withTilt(withTurn(cell, way.turn), way.tilt);
}

/** Most shapes have the same left and right side, so the first try is the answer. A corner needs a search. */
function findMirror(kind: number, axis: MirrorAxis, plainTurn: number): { tilt: number; turn: number } {
	const at = axis === 'x' ? 0 : 1;
	const mirrored = formOf(kind).solids.map(({ sides }) => ({
		sides: sides.map(({ points }) => ({ points: points.map((point) => point.map((value, side) => (side === at ? 1 - value : value)) as unknown as Point) })),
	}));
	const wanted = keyOf(mirrored);
	const tilt = tiltOf(kind);
	const swapped = tilt === 4 ? 5 : tilt === 5 ? 4 : tilt;
	const ways = [{ tilt: swapped, turn: plainTurn }, ...TURNS.map((turn) => ({ tilt, turn })), ...ALL_TILTS.flatMap((other) => TURNS.map((turn) => ({ tilt: other, turn })))];
	return ways.find((way) => formOf(block(0, shapeOf(kind), way.turn, 0, way.tilt)).key === wanted) ?? ways[0];
}

/** Where to look in a cell to see how high a shape is. Close enough to each other to find one bar. */
const LOOKS = Array.from({ length: 9 }, (_, at) => (at + 0.5) / 9);
const HEIGHTS = 32;
/** A zombie can step on this much of a block. */
const STEP_UP = 0.6;

const walks = new Map<number, boolean>();

/** True when a zombie walks through this cell on top of the shape, like on a ramp. All other shapes are a wall for it. */
export function isLow(cell: number): boolean {
	const kind = withTurn(formKind(cell), 0);
	let low = walks.get(kind);
	if (low === undefined) {
		const heights = LOOKS.flatMap((x) => LOOKS.map((y) => heightAt(kind, x, y)));
		const [lowest, highest] = [Math.min(...heights), Math.max(...heights)];
		// A shape with a free space under it hangs in the cell, so its height is not a number.
		low = highest <= STEP_UP || (lowest > 0 && lowest <= STEP_UP);
		walks.set(kind, low);
	}
	return low;
}

/** The top of the shape at a point. NaN when there is a free space under a part of it. */
function heightAt(cell: number, x: number, y: number): number {
	const isFull = Array.from({ length: HEIGHTS }, (_, at) => isInForm(cell, [x, y, (at + 0.5) / HEIGHTS]));
	const top = isFull.lastIndexOf(true) + 1;
	const isClosedBelow = isFull.slice(0, top).every(Boolean);
	return isClosedBelow ? top / HEIGHTS : NaN;
}

/** What turns to the block that the player tapped the side of. */
export const isSticky = (cell: number): boolean => (isFitting(cell) ? Boolean(FITTINGS[fittingOf(cell)].sticks) : isBlock(cell) && Boolean(SHAPES[shapeOf(cell)].sticks) && tiltOf(cell) === 0);
