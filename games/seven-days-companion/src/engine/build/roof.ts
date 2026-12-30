// The two kinds of roof: ramps on all sides, or two slopes with a ridge.
import { RAMP } from '../../config/blocks.ts';
import { LAYERS } from '../grid.ts';
import type { Box } from '../grid.ts';
import { cornerOf, Plan } from './area.ts';
import { sizeOf } from './box.ts';
import type { Mold } from './blocks.ts';
import { areasOf, shapeId } from './recipe.ts';
import type { Recipe } from './recipe.ts';

const RAMP_CORNER = shapeId('ramp-corner');
const RAMP_INNER = shapeId('ramp-inner');
const PYRAMID = shapeId('pyramid');
const SLAB = shapeId('slab');

/** Ramps on all sides, also around the corners of a plan with a bend. Each ring stands on blocks of the ring before it. */
export function makeHipRoof(mold: Mold, recipe: Recipe) {
	let plan = Plan.of(areasOf(recipe));
	for (let z = recipe.box.z0; plan.cells.length && z < LAYERS; z++) {
		const inner = plan.inner();
		for (const cell of plan.cells) {
			const { x, y } = cell;
			if (inner.has(x, y)) {
				if (inner.isRim(cell)) mold.put(x, y, z);
				continue;
			}
			const sides = plan.openSides(cell);
			const corner = sides.length === 2 ? cornerOf(sides) : null;
			if (sides.length === 0) mold.put(x, y, z, mold.shape(RAMP_INNER, plan.openCorners(cell)[0]));
			else if (sides.length === 1) mold.put(x, y, z, mold.shape(RAMP, (sides[0] + 2) % 4));
			else if (corner !== null) mold.put(x, y, z, mold.shape(RAMP_CORNER, corner));
			else mold.put(x, y, z, mold.shape(sides.length === 4 ? PYRAMID : SLAB));
		}
		plan = inner;
	}
}

/** Two slopes, with the ridge along the longer side. Both ends are closed. */
export function makeGableRoof(mold: Mold, box: Box) {
	const [width, depth] = sizeOf(box);
	const isAcross = width > depth;
	// `a` goes over the slope and `b` along the ridge.
	const [a0, a1, b0, b1] = isAcross ? [box.y0, box.y1, box.x0, box.x1] : [box.x0, box.x1, box.y0, box.y1];
	const row = (from: number, to: number, start: number, end: number, z: number, cell?: number) => {
		mold.fill(isAcross ? { x0: start, x1: end, y0: from, y1: to, z0: z, z1: z } : { x0: from, x1: to, y0: start, y1: end, z0: z, z1: z }, cell);
	};
	let [low, high, z] = [a0, a1, box.z0];
	for (; low < high; z++) {
		row(low, low, b0, b1, z, mold.shape(RAMP, isAcross ? 2 : 1));
		row(high, high, b0, b1, z, mold.shape(RAMP, isAcross ? 0 : 3));
		low++;
		high--;
		if (low > high) return;
		for (const side of [low, high]) row(side, side, b0, b1, z);
		for (const end of [b0, b1]) row(low, high, end, end, z);
	}
	row(low, high, b0, b1, z, mold.shape(SLAB));
}
