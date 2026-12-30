// Where someone walks on a ramp: what must stay free, the door at its end, and the fences that open for it.
import { DOOR, FITTINGS, SHAPES } from '../../config/blocks.ts';
import { EMPTY, fitting, fittingOf, isBlock, isFitting, shapeOf } from '../cell.ts';
import { indexOf, isInside } from '../grid.ts';
import type { Grid, Spot } from '../grid.ts';
import { Plan } from './area.ts';
import { acrossOf, landingsOf, stepsOf, WAYS } from './lane.ts';
import type { Lane } from './lane.ts';
import { withMirrored } from './mirror.ts';
import { isWay, laneOf } from './recipe.ts';
import type { Recipe } from './recipe.ts';
import type { Link } from './route.ts';
import { entranceOf } from './stand.ts';

/** The cells that must stay free, so that someone can walk there: over a ramp, at the top of a ladder, and into a fighting spot. */
export function walkwayOf(size: number, recipe: Recipe): number[] {
	const { kind, link, mirror } = recipe;
	const through = kind === 'ladder' && link ? throughWall(link, 1) : entranceOf(recipe);
	const free = isWay(kind) ? walkwayOfLane(size, laneOf(recipe)) : through.filter(({ x, y, z }) => isInside(size, x, y, z)).map(({ x, y, z }) => indexOf(size, x, y, z));
	return [...withMirrored(size, new Map(free.map((index) => [index, 0])), mirror).keys()];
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

const WALK_HEIGHT = 2;

/** The cells of the wall that someone walks through at this place. */
function throughWall({ x, y, z, turn }: Link, width: number): Spot[] {
	const [dx, dy] = WAYS[turn];
	return acrossOf({ x: x + dx, y: y + dy, turn }, width).flatMap((cell) => Array.from({ length: WALK_HEIGHT }, (_, up) => ({ ...cell, z: z + up })));
}

/** Both ends of a hallway. */
export const doorwaysOf = ({ from, link, width = 1 }: Recipe): Spot[][] => [from, link].flatMap((end) => (end ? [throughWall(end, width)] : []));

/** What a part changes in the wall where it arrives, one list for each place. A hallway and a fighting spot make a hole, and all others make a door. */
export function doorsOf(size: number, recipe: Recipe): Map<number, number>[] {
	const { kind, link, mirror } = recipe;
	const cellsAt = (spots: Spot[], cell: number) => withMirrored(size, new Map(spots.filter(({ x, y, z }) => isInside(size, x, y, z)).map(({ x, y, z }) => [indexOf(size, x, y, z), cell])), mirror);
	if (kind === 'hall') return doorwaysOf(recipe).map((spots) => cellsAt(spots, EMPTY));
	const entrance = entranceOf(recipe);
	if (entrance.length) return [cellsAt(entrance, EMPTY)];
	return link?.isDoor ? [cellsAt(throughWall(link, 1), fitting(DOOR, (link.turn + 2) % 4))] : [];
}

/** Fences open and torches go where a ramp goes through. */
export function openingsOf(grid: Grid, recipe: Recipe): number[] {
	return walkwayOf(grid.size, recipe).filter((index) => {
		const cell = grid.cells[index];
		return isBlock(cell) ? SHAPES[shapeOf(cell)].isOpen : isFitting(cell) && FITTINGS[fittingOf(cell)].isSmall;
	});
}
