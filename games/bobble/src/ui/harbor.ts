/** Types and helpers for the harbor. */
import type { Placed } from '../core/rules.ts';
import { colOf, rowOf, shipDef } from '../core/rules.ts';
import type { BoatState } from './boat.ts';

export interface HarborBoat {
	p: Placed;
	state: BoatState;
}

/** A shot that just landed, for its animation. */
export interface Fresh {
	id: number;
	/** Each cell shot, and when its lantern lands (ms from now). */
	cells: Map<number, number>;
	/** How long a cast lantern flies before it lands, in ms. 0 for no cast. */
	cast: number;
	/** Where the cast comes from: your side (below) or the rival's (above). */
	from: 'below' | 'above';
	/** A Flare's area, lit for a moment before its lanterns land. */
	area?: Box;
}

/** A box of cells, for the rival's aim circle and a Flare's glow. */
export interface Box {
	r: number;
	c: number;
	w: number;
	h: number;
}

export const boxStyle = (b: Box) => `left: ${b.c * 10}%; top: ${b.r * 10}%; width: ${b.w * 10}%; height: ${b.h * 10}%;`;

export const atStyle = (i: number) => `left: ${colOf(i) * 10}%; top: ${rowOf(i) * 10}%;`;

export function boatBox(p: Placed) {
	const len = shipDef(p.id).len;
	return `${atStyle(p.at)} width: ${(p.dir === 'h' ? len : 1) * 10}%; height: ${(p.dir === 'v' ? len : 1) * 10}%;`;
}
