// A ramp as a painted line: bends with a height, and between them the steps that climb, go flat or go down.
import { GROUND, LAYERS } from '../grid.ts';
import type { Box } from '../grid.ts';

/** `z` is the level that the feet are on after this bend. */
export interface Bend {
	x: number;
	y: number;
	z: number;
}
export type Rise = -1 | 0 | 1;
/** One cell of the line. */
export interface Step {
	x: number;
	y: number;
	/** The level of the feet before this step. */
	z: number;
	by: Rise;
	/** The way that the line goes here. */
	turn: number;
	/** A gentle ramp needs two steps for one level: 0 is the first of them. */
	half: 0 | 1;
}
export interface Lane {
	points: Bend[];
	width: number;
	style: string;
	/** Only for a line of one cell, which has no direction of its own. */
	turn: number;
	/** The last cell stays flat, in front of a door. */
	endsFlat?: boolean;
}

/** By turn: back, right, front, left. */
export const WAYS: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const turnOfWay = (dx: number, dy: number): number => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
export const opposite = (turn: number): number => (turn + 2) % 4;

/** Room for the feet and the head on the highest level. */
export const TOP_LEVEL = LAYERS - 3;
export const runOf = (style: string): number => (style === 'gentle' ? 2 : 1);

/** How far a landing goes to the low and to the high side of its bend. */
const sidesOf = (width: number) => ({ low: (width - 1) >> 1, high: width - 1 - ((width - 1) >> 1) });
const isUpward = (turn: number) => turn === 1 || turn === 2;
/** The cells of a landing before its bend and after it, seen by someone who walks this way. */
export const landingOf = (width: number, turn: number) => {
	const { low, high } = sidesOf(width);
	return isUpward(turn) ? { before: low, after: high } : { before: high, after: low };
};

const distance = (a: Bend, b: Bend) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** The direction of each stretch. One without length goes the way of the one before it. */
export function turnsOf({ points, turn }: Pick<Lane, 'points' | 'turn'>): number[] {
	const own = points.slice(1).map((point, at) => (distance(point, points[at]) ? turnOfWay(point.x - points[at].x, point.y - points[at].y) : null));
	const first = own.find((one) => one !== null) ?? turn;
	let last = first;
	return own.map((one) => (last = one ?? last));
}

/** The first and the last cell of a stretch that can climb. Bends stay flat. */
function climbingPart(lane: Lane, stretch: number, turns = turnsOf(lane)): [number, number] {
	const { points, width, endsFlat } = lane;
	const length = distance(points[stretch], points[stretch + 1]);
	const turn = turns[stretch];
	const [comesFrom, goesTo] = [turns[stretch - 1], turns[stretch + 1]];
	const from = stretch === 0 ? 0 : 1 + (comesFrom === turn ? 0 : landingOf(width, turn).after);
	const isLast = stretch === points.length - 2;
	const to = length - (isLast ? (endsFlat ? 1 : 0) : goesTo === turn ? 0 : landingOf(width, turn).before + 1);
	return [from, to];
}

export const mostRise = (lane: Lane, stretch: number): number => {
	const [from, to] = climbingPart(lane, stretch);
	return Math.max(0, Math.floor((to - from + 1) / runOf(lane.style)));
};

export function stepsOf(lane: Lane): Step[] {
	const { points, style, turn } = lane;
	const run = runOf(style);
	if (points.length < 2) return points.map(({ x, y, z }) => ({ x, y, z, by: 0, turn, half: 0 }));
	const turns = turnsOf(lane);
	const steps: Step[] = [];
	let level = points[0].z;
	for (let stretch = 0; stretch < turns.length; stretch++) {
		const [start, end] = [points[stretch], points[stretch + 1]];
		const [dx, dy] = WAYS[turns[stretch]];
		const [, to] = climbingPart(lane, stretch, turns);
		const wanted = end.z - level;
		const rise = Math.min(Math.abs(wanted), mostRise(lane, stretch));
		const by = Math.sign(wanted) as Rise;
		for (let at = stretch ? 1 : 0; at <= distance(start, end); at++) {
			const inRamp = at - (to - rise * run + 1);
			const climbs = inRamp >= 0 && at <= to;
			const half = climbs ? ((inRamp % run) as 0 | 1) : 0;
			steps.push({ x: start.x + dx * at, y: start.y + dy * at, z: level, by: climbs ? by : 0, turn: turns[stretch], half });
			if (climbs && half === run - 1) level += by;
		}
	}
	return steps;
}

const levelAfter = (step: Step, run: number) => step.z + (step.half === run - 1 ? step.by : 0);

/** The bends of a list of steps: where the way turns, and where it starts or stops to climb. */
export function bendsOf(steps: Step[], style: string): Bend[] {
	const run = runOf(style);
	const bends: Bend[] = [{ x: steps[0].x, y: steps[0].y, z: steps[0].z }];
	steps.forEach((step, at) => {
		const next = steps[at + 1];
		if (next && next.turn === step.turn && next.by === step.by) return;
		const bend = { x: step.x, y: step.y, z: levelAfter(step, run) };
		const last = bends.at(-1)!;
		if (last.x !== bend.x || last.y !== bend.y || last.z !== bend.z) bends.push(bend);
	});
	return bends;
}

/** Numbers the levels again, from the first step on. */
export function withLevels(steps: Step[], start: number, style: string): Step[] {
	const run = runOf(style);
	let level = start;
	let half: 0 | 1 = 0;
	return steps.map((step) => {
		const next = { ...step, z: level, half: step.by ? half : (0 as const) };
		if (step.by) {
			if (half === run - 1) level += step.by;
			half = ((half + 1) % run) as 0 | 1;
		}
		return next;
	});
}

/** The cells next to each other over the width of the line. */
export function acrossOf({ x, y, turn }: Pick<Step, 'x' | 'y' | 'turn'>, width: number): { x: number; y: number }[] {
	const { low } = sidesOf(width);
	return Array.from({ length: width }, (_, at) => (turn % 2 ? { x, y: y - low + at } : { x: x - low + at, y }));
}

export interface Landing {
	x0: number;
	y0: number;
	x1: number;
	y1: number;
	z: number;
}
/** The squares at the bends where the way turns. */
export function landingsOf(lane: Lane): Landing[] {
	const turns = turnsOf(lane);
	const { low, high } = sidesOf(lane.width);
	const steps = stepsOf(lane);
	return lane.points.slice(1, -1).flatMap(({ x, y }, at) => {
		if (turns[at] === turns[at + 1]) return [];
		const last = steps.findLastIndex((step) => step.x === x && step.y === y && step.turn === turns[at]);
		return [{ x0: x - low, y0: y - low, x1: x + high, y1: y + high, z: steps[Math.max(0, last)].z }];
	});
}

/** Takes away the height that a stretch is too short for. */
export function clampHeights(lane: Lane): Lane {
	let level = lane.points[0].z;
	const points = lane.points.map((point, at) => {
		if (!at) return point;
		const most = mostRise(lane, at - 1);
		level += Math.max(-most, Math.min(most, point.z - level));
		return { ...point, z: level };
	});
	return { ...lane, points };
}

const isOnPlot = (size: number, { x, y, z }: Bend) => x >= 0 && y >= 0 && x < size && y < size && z >= GROUND && z <= TOP_LEVEL;

/** Pulls a bend up or down. All that comes after it goes along, and a stretch that is too short grows. */
export function liftBend<Kind extends Lane>(size: number, lane: Kind, at: number, by: number): Kind {
	if (at < 1) return lane;
	const way = turnsOf(lane)[at - 1];
	const [dx, dy] = WAYS[way];
	for (let left = Math.abs(by); left > 0; left--) {
		const lift = Math.sign(by) * left;
		const rise = Math.abs(lane.points[at].z + lift - lane.points[at - 1].z);
		const [from, to] = climbingPart(lane, at - 1);
		const longer = Math.max(0, rise * runOf(lane.style) - Math.max(0, to - from + 1));
		const points = lane.points.map((point, other) => (other < at ? point : { x: point.x + dx * longer, y: point.y + dy * longer, z: point.z + lift }));
		if (points.every((point) => isOnPlot(size, point))) return { ...lane, points };
	}
	return lane;
}

/** Drags a bend over the ground. The stretches next to it stay straight. Null when the line would go back over itself. */
export function moveBend<Kind extends Lane>(size: number, lane: Kind, at: number, dx: number, dy: number): Kind | null {
	const { points } = lane;
	const shifts = points.map(() => ({ x: 0, y: 0 }));
	shifts[at] = { x: dx, y: dy };
	for (const side of [-1, 1]) {
		let [carryX, carryY] = [dx, dy];
		for (let other = at + side; other >= 0 && other < points.length; other += side) {
			const near = points[other - side];
			// Along a stretch, only the end moves. Across it, the whole stretch goes along.
			if (points[other].y !== near.y || points[other].x === near.x) carryX = points[other].x === near.x ? carryX : 0;
			if (points[other].x !== near.x) carryX = 0;
			if (points[other].y !== near.y) carryY = 0;
			if (!carryX && !carryY) break;
			shifts[other] = { x: carryX, y: carryY };
		}
	}
	const next = { ...lane, points: points.map((point, other) => ({ ...point, x: point.x + shifts[other].x, y: point.y + shifts[other].y })) };
	const [before, after] = [turnsOf(lane), turnsOf(next)];
	const goesBack = after.some((turn, stretch) => stretch > 0 && turn === opposite(after[stretch - 1]) && before[stretch] !== opposite(before[stretch - 1]));
	if (goesBack || !next.points.every((point) => isOnPlot(size, { ...point, z: GROUND }))) return null;
	return { ...next, points: clampHeights(next).points };
}

export function boundsOfLane(lane: Lane): Box {
	const cells = stepsOf(lane).flatMap((step) => acrossOf(step, lane.width).map((cell) => ({ ...cell, z: step.z })));
	const landings = landingsOf(lane);
	const pick = (get: (cell: { x: number; y: number }) => number) => [...cells.map(get), ...landings.flatMap(({ x0, y0, x1, y1 }) => [get({ x: x0, y: y0 }), get({ x: x1, y: y1 })])];
	const [columns, rows, levels] = [pick(({ x }) => x), pick(({ y }) => y), lane.points.map(({ z }) => z)];
	const [low, high] = [Math.min(...levels), Math.max(...levels)];
	return { x0: Math.min(...columns), y0: Math.min(...rows), z0: Math.max(GROUND, low > GROUND ? low - 1 : low), x1: Math.max(...columns), y1: Math.max(...rows), z1: Math.max(low, high - 1) };
}
