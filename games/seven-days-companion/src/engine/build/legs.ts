// Legs under a part that stands up in the air, and what a new part may push away.
import { FITTINGS } from '../../config/blocks.ts';
import { fittingOf, isFitting } from '../cell.ts';
import { GROUND } from '../grid.ts';
import { Plan } from './area.ts';
import { postsOf } from './blocks.ts';
import { WAYS } from './lane.ts';
import { areasOf } from './recipe.ts';
import type { Recipe } from './recipe.ts';

export const isTrap = (cell: number): boolean => isFitting(cell) && FITTINGS[fittingOf(cell)].group === 'trap';
/** Traps, torches and pictures. A new part takes their place. */
export const givesWay = (cell: number): boolean => isFitting(cell) && (isTrap(cell) || Boolean(FITTINGS[fittingOf(cell)].isSmall));

/** One leg: its place, and the level right under the floor that it holds. */
export interface Leg {
	x: number;
	y: number;
	top: number;
}

/** One under each corner, and more along a long side. */
export function legsOf(recipe: Recipe): Leg[] {
	const { box, kind, turn, hasLegs } = recipe;
	if (!hasLegs || box.z0 + Number(kind === 'ladder') < GROUND) return [];
	if (kind === 'ladder') return [{ x: box.x0 + WAYS[turn][0], y: box.y0 + WAYS[turn][1], top: box.z1 - 2 }];
	const top = kind === 'floor' ? box.z0 - 1 : box.z0 - 2;
	const plan = Plan.of(areasOf(recipe));
	const places = new Map<string, Leg>();
	for (const { x0, y0, x1, y1 } of areasOf(recipe)) for (const x of postsOf(x0, x1)) for (const y of postsOf(y0, y1)) if (plan.isRim({ x, y })) places.set(`${x} ${y}`, { x, y, top });
	return [...places.values()];
}
