// What a body can touch: how high and how low each block is under a square, cut from its exact form.
import { FITTINGS, SHAPES } from '../config/blocks.ts';
import { fittingOf, isBlock, isFitting, shapeOf, tiltOf, turnOf } from './cell.ts';
import { indexOf, isEarth, LAYERS } from './grid.ts';
import type { Grid } from './grid.ts';
import { formOf, placeSolid } from './orient.ts';
import type { PlacedSolid } from './orient.ts';
import { box } from './solids.ts';
import type { Point } from './solids.ts';

/** A solid piece above a square, from its lowest to its highest point. */
export interface Span {
	low: number;
	high: number;
}

/** Nobody fits between two bars, so for a body they are one thin wall. */
const FENCES: Record<string, ReturnType<typeof box>> = { bars: box(0, 0, 0, 1, 0.125, 1), railing: box(0, 0, 0, 1, 0.12, 1) };
const NONE: PlacedSolid[] = [];
const known = new Map<number, PlacedSolid[]>();

function findSolids(cell: number): PlacedSolid[] {
	if (isFitting(cell)) return FITTINGS[fittingOf(cell)].path === 'closed' ? formOf(cell).solids : NONE;
	if (!isBlock(cell)) return NONE;
	const fence = FENCES[SHAPES[shapeOf(cell)].id];
	return fence ? [placeSolid(fence, tiltOf(cell), turnOf(cell))] : formOf(cell).solids;
}

function solidsIn(cell: number): PlacedSolid[] {
	let solids = known.get(cell);
	if (!solids) known.set(cell, (solids = findSolids(cell)));
	return solids;
}

/** The part of a flat shape on one side of a line: `way * point[axis] <= edge`. */
function cut(points: Point[], axis: 0 | 1, way: 1 | -1, edge: number): Point[] {
	const kept: Point[] = [];
	points.forEach((point, at) => {
		const next = points[(at + 1) % points.length];
		const [a, b] = [way * point[axis] - edge, way * next[axis] - edge];
		if (a <= 0) kept.push(point);
		if (a < 0 === b < 0 || a === b) return;
		const part = a / (a - b);
		kept.push([point[0] + (next[0] - point[0]) * part, point[1] + (next[1] - point[1]) * part, point[2] + (next[2] - point[2]) * part]);
	});
	return kept;
}

/** The highest and the lowest point of a solid in a square. They are always on one of its sides. */
function spanOf({ sides }: PlacedSolid, x0: number, y0: number, x1: number, y1: number): Span | null {
	let [low, high] = [Infinity, -Infinity];
	for (const { points } of sides) {
		const inSquare = cut(cut(cut(cut(points, 0, 1, x1), 0, -1, -x0), 1, 1, y1), 1, -1, -y0);
		for (const [, , z] of inSquare) {
			low = Math.min(low, z);
			high = Math.max(high, z);
		}
	}
	return high > low ? { low, high } : null;
}

/** Everything solid above a square around a point, between two heights. `open` has the doors that stand open. */
export function spansAt(grid: Grid, x: number, y: number, radius: number, from: number, to: number, open: ReadonlySet<number>): Span[] {
	const { size, cells } = grid;
	const spans: Span[] = [];
	const [column0, column1] = [Math.max(0, Math.floor(x - radius)), Math.min(size - 1, Math.floor(x + radius))];
	const [row0, row1] = [Math.max(0, Math.floor(y - radius)), Math.min(size - 1, Math.floor(y + radius))];
	for (let z = Math.max(0, Math.floor(from)); z <= Math.min(LAYERS - 1, Math.floor(to)); z++) {
		for (let row = row0; row <= row1; row++) {
			for (let column = column0; column <= column1; column++) {
				const index = indexOf(size, column, row, z);
				if (isEarth(grid, index)) spans.push({ low: z, high: z + 1 });
				if (open.has(index)) continue;
				for (const solid of solidsIn(cells[index])) {
					const span = spanOf(solid, x - radius - column, y - radius - row, x + radius - column, y + radius - row);
					if (span) spans.push({ low: z + span.low, high: z + span.high });
				}
			}
		}
	}
	return spans;
}
