// Where someone walks on a ramp: what must stay free, the door at its end, and the fences that open for it.
import { DOOR, FITTINGS, SHAPES } from '../../config/blocks.ts';
import { fitting, isBlock, shapeOf } from '../cell.ts';
import { indexOf, isInside } from '../grid.ts';
import type { Grid } from '../grid.ts';
import { Plan } from './area.ts';
import { acrossOf, landingsOf, stepsOf, WAYS } from './lane.ts';
import type { Lane } from './lane.ts';
import { withMirrored } from './mirror.ts';
import { laneOf } from './recipe.ts';
import type { Recipe } from './recipe.ts';

/** The cells that must stay free above a ramp, so that someone can walk there. */
export function walkwayOf(size: number, recipe: Recipe): number[] {
	return recipe.kind === 'ramp' ? [...withMirrored(size, new Map(walkwayOfLane(size, laneOf(recipe)).map((index) => [index, 0])), recipe.mirror).keys()] : [];
}

export function walkwayOfLane(size: number, lane: Lane): number[] {
	const free: number[] = [];
	const add = (x: number, y: number, low: number, high: number) => {
		for (let z = low; z <= high; z++) if (isInside(size, x, y, z)) free.push(indexOf(size, x, y, z));
	};
	const steps = stepsOf(lane);
	for (const step of steps) for (const { x, y } of acrossOf(step, lane.width)) add(x, y, step.by > 0 ? step.z + 1 : step.z, step.by > 0 ? step.z + 2 : step.z + 1);
	for (const { z, ...square } of landingsOf(lane)) for (const { x, y } of Plan.of([square]).cells) add(x, y, z, z + 1);
	const last = steps.at(-1)!;
	const [dx, dy] = WAYS[last.turn];
	const level = lane.points.at(-1)!.z;
	for (const { x, y } of acrossOf(last, lane.width)) add(x + dx, y + dy, level, level + 1);
	return free;
}

/** The door that a ramp makes where it arrives. */
export function doorOf(size: number, { link, mirror }: Recipe): Map<number, number> {
	const cells = new Map<number, number>();
	if (!link?.isDoor) return cells;
	const [dx, dy] = WAYS[link.turn];
	for (let up = 0; up < FITTINGS[DOOR].tall; up++) if (isInside(size, link.x + dx, link.y + dy, link.z + up)) cells.set(indexOf(size, link.x + dx, link.y + dy, link.z + up), fitting(DOOR, (link.turn + 2) % 4));
	return withMirrored(size, cells, mirror);
}

/** A fence opens where a ramp goes through it. */
export function openingsOf(grid: Grid, recipe: Recipe): number[] {
	return walkwayOf(grid.size, recipe).filter((index) => isBlock(grid.cells[index]) && SHAPES[shapeOf(grid.cells[index])].isOpen);
}
