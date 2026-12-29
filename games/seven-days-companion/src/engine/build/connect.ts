// Where a ramp can arrive on a building, and the ramp that gets there.
import { DOOR, SHAPES } from '../../config/blocks.ts';
import { fittingOf, isBlock, isFitting, isThing, shapeOf, turnOf } from '../cell.ts';
import { GROUND, indexOf, isInside, LAYERS, spotOf } from '../grid.ts';
import type { Grid, Spot } from '../grid.ts';
import type { Point } from '../solids.ts';
import { bendsOf, opposite, stepsOf, turnOfWay, WAYS } from './lane.ts';
import type { Bend, Step } from './lane.ts';
import type { Recipe } from './recipe.ts';
import { wayOnTo, wayUpTo } from './route.ts';
import type { Link } from './route.ts';

export type Goal = Link & {
	/** Makes a place that is further from the pointer less wanted. */
	extra?: number;
};

const MAX_FLOOR = 900;
/** A click this high above a floor still means the door, not the roof. */
const DOOR_REACH = 2;

const isOpen = (cell: number) => !isThing(cell) || (isBlock(cell) && Boolean(SHAPES[shapeOf(cell)].isOpen));
const isDoor = (cell: number) => isFitting(cell) && fittingOf(cell) === DOOR;
const isSlope = (cell: number) => isBlock(cell) && ['ramps', 'stairs'].includes(SHAPES[shapeOf(cell)].group);

/** Outside of a wall cell, looking in. */
const linkAt = ({ x, y }: Pick<Spot, 'x' | 'y'>, z: number, out: number, isDoor: boolean): Link => ({ x: x + WAYS[out][0], y: y + WAYS[out][1], z, turn: opposite(out), isDoor });

/** All places that the player can mean when they point at this block. Empty when a ramp cannot go there. */
export function goalsAt(grid: Grid, index: number, side: Point): Goal[] {
	const { size, cells } = grid;
	const spot = spotOf(size, index);
	const cellAt = (x: number, y: number, z: number) => (isInside(size, x, y, z) ? cells[indexOf(size, x, y, z)] : 0);
	const out = side[2] === 0 ? turnOfWay(side[0], side[1]) : null;
	const cell = cells[index];
	if (isDoor(cell)) {
		let { z } = spot;
		while (isDoor(cellAt(spot.x, spot.y, z - 1))) z--;
		const looks = turnOf(cell);
		return [linkAt(spot, z, out !== null && out % 2 === looks % 2 ? out : looks, true)];
	}
	if (!isBlock(cell) || isSlope(cell)) return [];
	if (out === null) return side[2] > 0 ? edgesOf(grid, { ...spot, z: spot.z + 1 }) : [];
	const inside = { x: spot.x - WAYS[out][0], y: spot.y - WAYS[out][1] };
	if (!isThing(cellAt(inside.x, inside.y, spot.z))) {
		let floor = spot.z;
		while (floor > GROUND && !isThing(cellAt(inside.x, inside.y, floor - 1))) floor--;
		if (floor > GROUND && spot.z - floor <= DOOR_REACH) return [linkAt(spot, floor, out, true)];
	}
	let top = spot.z;
	while (top + 1 < LAYERS && !isOpen(cellAt(spot.x, spot.y, top + 1))) top++;
	return [linkAt(spot, top + 1, out, false)];
}

/** The outside of all edges of the flat place around this cell. */
function edgesOf(grid: Grid, start: Spot): Goal[] {
	const { size, cells } = grid;
	const isFloor = (x: number, y: number) => isInside(size, x, y, start.z) && isOpen(cells[indexOf(size, x, y, start.z)]) && isThing(cells[indexOf(size, x, y, start.z - 1)]);
	const found = new Map([[start.y * size + start.x, start as { x: number; y: number }]]);
	const goals: Goal[] = [];
	for (const { x, y } of found.values()) {
		if (found.size > MAX_FLOOR) return [];
		WAYS.forEach(([dx, dy], out) => {
			if (isFloor(x + dx, y + dy)) found.set((y + dy) * size + x + dx, { x: x + dx, y: y + dy });
			else if (isInside(size, x + dx, y + dy)) goals.push({ ...linkAt({ x, y }, start.z, out, false), extra: (Math.abs(x - start.x) + Math.abs(y - start.y)) * 2 });
		});
	}
	return goals;
}

/** A ramp with its last piece found by itself. From `sketch` on, or from the ground when there is no sketch. A line that the hand still draws is not `isFixed`, so its end can give way. */
export function connected(grid: Grid, recipe: Recipe, goals: Goal[], sketch?: Bend[], isFixed = true): Recipe | null {
	const { width = 1, style } = recipe;
	const shape = { width, style };
	const drawn = sketch && stepsOf({ points: sketch, width, style, turn: recipe.turn });
	const found = drawn ? wayOnTo(grid, drawn, goals, shape, isFixed) : wayUpTo(grid, goals, shape);
	if (!found) return null;
	const { x, y, z, turn, isDoor } = found.link;
	return { ...recipe, points: bendsOf(found.steps, style), sketch: drawn && bendsOf(kept(drawn, found.steps), style), link: { x, y, z, turn, isDoor }, turn: found.steps[0].turn };
}

/** The part of the drawing that is still in the ramp. */
function kept(drawn: Step[], steps: Step[]): Step[] {
	const end = drawn.findIndex((step, at) => at > 0 && (step.x !== steps[at]?.x || step.y !== steps[at].y || step.by !== steps[at].by));
	return end < 0 ? drawn : drawn.slice(0, end);
}
