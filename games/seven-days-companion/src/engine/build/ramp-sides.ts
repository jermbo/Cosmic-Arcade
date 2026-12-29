// Bars or walls next to a ramp, on a floor of their own. Both ends stay open.
import { POLE } from '../../config/blocks.ts';
import { GROUND } from '../grid.ts';
import type { PathEdge } from '../path.ts';
import { Plan } from './area.ts';
import type { Mold } from './blocks.ts';
import { acrossOf, landingsOf, stepsOf, WAYS } from './lane.ts';
import type { Lane, Step } from './lane.ts';

const AROUND = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ dx, dy }))).filter(({ dx, dy }) => dx || dy);

export function addRampSides(mold: Mold, lane: Lane, edge: Exclude<PathEdge, 'open'>) {
	const steps = stepsOf(lane);
	/** Each cell that someone walks on: the lowest level of the feet, and how high the side goes. */
	const walked = [
		...steps.flatMap((step) => acrossOf(step, lane.width).map((cell) => ({ ...cell, z: step.by < 0 ? step.z - 1 : step.z, height: step.by ? 3 : 2 }))),
		...landingsOf(lane).flatMap(({ z, ...square }) => Plan.of([square]).cells.map((cell) => ({ ...cell, z, height: 2 }))),
	];
	const isFree = freeSpaceOf(walked);
	const isAtAnEnd = endsOf(steps, lane.width);
	for (const { x, y, z, height } of walked) {
		for (const { dx, dy } of AROUND) {
			const [sideX, sideY] = [x + dx, y + dy];
			if (isAtAnEnd(sideX, sideY)) continue;
			for (let level = z - 1; level < z + height; level++) {
				if (level < GROUND || isFree(sideX, sideY, level)) continue;
				mold.putFree(sideX, sideY, level, level < z || edge === 'walls' ? undefined : mold.shape(POLE));
			}
		}
	}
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
