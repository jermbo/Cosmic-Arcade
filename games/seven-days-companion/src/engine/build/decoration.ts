// Torches, beds and all other things that the player puts in a room or on its walls. They stay with the room.
import { isFitting } from '../cell.ts';
import type { Box } from '../grid.ts';
import { Plan } from './area.ts';
import { WAYS } from './lane.ts';
import { areasOf } from './recipe.ts';
import type { Recipe } from './recipe.ts';
import type { World } from './world.ts';

const HOLDS_THINGS = new Set(['room', 'floor', 'stand']);

export const isDecoration = ({ kind, cell }: Recipe): boolean => kind === 'block' && isFitting(cell);

/** The room that this place is in, on top of, or right next to. */
export function roomAround({ built }: World, { x0: x, y0: y, z0: z }: Box): number | null {
	for (const [id, { recipe }] of built) {
		const { box, kind } = recipe;
		if (!HOLDS_THINGS.has(kind) || z < box.z0 || z > box.z1 + 1) continue;
		const plan = Plan.of(areasOf(recipe));
		if (plan.has(x, y) || WAYS.some(([dx, dy]) => plan.has(x + dx, y + dy))) return id;
	}
	return null;
}
