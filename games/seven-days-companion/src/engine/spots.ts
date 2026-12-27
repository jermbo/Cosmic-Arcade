// How good is a place to fight from? What it sees of the route, how far that is, and what holds its floor.
import { FITTINGS } from '../config/blocks.ts';
import type { GameData } from '../config/blocks.ts';
import { fittingOf, isFitting } from './cell.ts';
import type { Stage } from './cell.ts';
import { spotOf } from './grid.ts';
import type { Grid } from './grid.ts';
import { findRoutes } from './routes.ts';
import type { Side } from './routes.ts';
import { canSee, distanceBetween } from './sight.ts';
import { supportUnder } from './supports.ts';
import type { Support } from './supports.ts';

export interface SpotReport {
	/** The place of the feet, on a real floor. */
	goal: number;
	/** The route that zombies take when the player stands here. */
	route: number[];
	arrives: boolean;
	breaks: number;
	/** The cells of the route that the player sees. */
	seen: number[];
	/** The part of those that a club or a spear can hit. */
	inReach: number[];
	/** The closest and the furthest cell that the player sees. */
	nearest: number;
	furthest: number;
	/** The least work that takes the floor away. Null when nothing near the ground does. */
	support: Support | null;
}

/** Null when nobody can stand there. */
export function reportSpot(grid: Grid, stage: Stage, data: GameData, spot: number, sides: Side[], supports: Support[]): SpotReport | null {
	const report = findRoutes(grid, stage, data, spot, sides);
	if (!report) return null;
	const { goal, routes } = report;
	const [main] = routes;
	const route = main.cells.filter((index) => index !== goal);
	const seen = route.filter((index) => canSee(grid, goal, index));
	const distances = seen.map((index) => distanceBetween(grid.size, goal, index));
	return {
		goal,
		route,
		arrives: main.arrives,
		breaks: main.breaks.length,
		seen,
		inReach: seen.filter((_, at) => distances[at] <= data.meleeReach),
		nearest: distances.length ? Math.min(...distances) : 0,
		furthest: distances.length ? Math.max(...distances) : 0,
		support: supportUnder(supports, goal - grid.size ** 2),
	};
}

export interface TrapUse {
	/** The place of the fitting in FITTINGS. */
	kind: number;
	/** How many of them touch the route. */
	traps: number;
	/** How many steps of the route they touch. */
	steps: number;
}

/** A trap with no known range counts when it is right next to the route. */
const UNKNOWN_REACH = 1.5;

export function trapsOn(grid: Grid, route: number[], data: GameData): TrapUse[] {
	const uses = new Map<number, { traps: number; steps: Set<number> }>();
	const places = route.map((index) => ({ index, ...spotOf(grid.size, index) }));
	grid.cells.forEach((cell, index) => {
		if (!isFitting(cell) || FITTINGS[fittingOf(cell)].group !== 'trap') return;
		const kind = fittingOf(cell);
		const { x, y, z } = spotOf(grid.size, index);
		const reach = FITTINGS[kind].path === 'open' ? 0 : data.ranges[FITTINGS[kind].id] || UNKNOWN_REACH;
		const hit = places.filter((place) => Math.hypot(place.x - x, place.y - y, place.z - z) <= reach);
		if (!hit.length) return;
		const use = uses.get(kind) ?? { traps: 0, steps: new Set() };
		use.traps++;
		for (const place of hit) use.steps.add(place.index);
		uses.set(kind, use);
	});
	return [...uses].map(([kind, { traps, steps }]) => ({ kind, traps, steps: steps.size }));
}
