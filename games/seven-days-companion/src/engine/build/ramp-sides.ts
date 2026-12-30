// Bars or walls next to a ramp, on a floor of their own. Both ends stay open. A hallway with walls also gets a top.
import { POLE } from '../../config/blocks.ts';
import { GROUND } from '../grid.ts';
import { Plan } from './area.ts';
import type { Mold } from './blocks.ts';
import { acrossOf, landingsOf, stepsOf, WAYS } from './lane.ts';
import type { Lane, Step } from './lane.ts';
import type { Recipe } from './recipe.ts';
import { doorwaysOf } from './walkway.ts';

const AROUND = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ dx, dy }))).filter(({ dx, dy }) => dx || dy);

export function addRampSides(mold: Mold, lane: Lane, recipe: Recipe) {
	const isHall = recipe.kind === 'hall';
	const hasWalls = recipe.edge === 'walls';
	const steps = stepsOf(lane);
	/** Each cell that someone walks on: the lowest level of the feet, and how high the side goes. */
	const walked = [
		...steps.flatMap((step, at) => acrossOf(step, lane.width).map((cell) => ({ ...cell, z: step.by < 0 ? step.z - 1 : step.z, height: 2 + Math.abs(step.by) + Number(isBelowRise(steps, at)) }))),
		...landingsOf(lane).flatMap(({ z, ...square }) => Plan.of([square]).cells.map((cell) => ({ ...cell, z, height: 2 }))),
	];
	const isFree = freeSpaceOf(walked);
	const isAtAnEnd = isHall ? doorwayCellsOf(recipe) : endsOf(steps, lane.width);
	for (const { x, y, z, height } of walked) {
		for (const { dx, dy } of AROUND) {
			const [sideX, sideY] = [x + dx, y + dy];
			if (isAtAnEnd(sideX, sideY)) continue;
			for (let level = z - 1; level < z + height; level++) {
				if (level < GROUND || isFree(sideX, sideY, level)) continue;
				mold.putFree(sideX, sideY, level, level < z || hasWalls ? undefined : mold.shape(POLE));
			}
		}
	}
	if (!isHall || !hasWalls) return;
	for (const { x, y, z, height } of walked) {
		for (const { dx, dy } of [{ dx: 0, dy: 0 }, ...AROUND]) {
			const [topX, topY] = [x + dx, y + dy];
			if (!isAtAnEnd(topX, topY) && !isFree(topX, topY, z + height)) mold.putFree(topX, topY, z + height);
		}
	}
}

/** At the foot of a stair, the body is still here when the feet go up. So the head needs one more block. */
const isBelowRise = (steps: Step[], at: number): boolean => (steps[at + 1]?.by ?? 0) > 0 || (steps[at - 1]?.by ?? 0) < 0;

/** A hallway ends in the walls of two rooms, so only its doorways stay open. */
function doorwayCellsOf(recipe: Recipe): (x: number, y: number) => boolean {
	const open = new Set(doorwaysOf(recipe).flat().map(({ x, y }) => `${x} ${y}`));
	return (x, y) => open.has(`${x} ${y}`);
}

function freeSpaceOf(walked: { x: number; y: number; z: number; height: number }[]): (x: number, y: number, z: number) => boolean {
	const free = new Set(walked.flatMap(({ x, y, z, height }) => Array.from({ length: height }, (_, up) => `${x} ${y} ${z + up}`)));
	return (x, y, z) => free.has(`${x} ${y} ${z}`);
}

/** The row in front of the first cell and the row behind the last one. */
function endsOf(steps: Step[], width: number): (x: number, y: number) => boolean {
	const rowAt = (step: Step, way: 1 | -1) => {
		const [dx, dy] = WAYS[step.turn];
		return acrossOf(step, width).flatMap(({ x, y }) => [-1, 0, 1].map((aside) => `${x + dx * way + dy * aside} ${y + dy * way + dx * aside}`));
	};
	const open = new Set([...rowAt(steps[0], -1), ...rowAt(steps.at(-1)!, 1)]);
	return (x, y) => open.has(`${x} ${y}`);
}
