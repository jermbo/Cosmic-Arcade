// Where do the zombies walk? The cheapest route from each side of the plot to the player.
import type { GameData } from '../config/blocks.ts';
import { isBlock } from './cell.ts';
import type { Stage } from './cell.ts';
import { GROUND, indexOf, spotOf } from './grid.ts';
import type { Grid } from './grid.ts';
import { WalkMap } from './walk.ts';
import type { Move } from './walk.ts';

/** The sides of the plot, in the order of the turns: back, right, front, left. */
export const SIDE_NAMES = ['Back', 'Right', 'Front', 'Left'] as const;
export type Side = 0 | 1 | 2 | 3;

export interface Route {
	/** The side of the plot it starts from. */
	side: Side;
	/** The cells of the feet, from the edge of the plot to the player. */
	cells: number[];
	cost: number;
	breaks: number[];
	/** The deepest drop that is a part of this route. */
	longestDrop: number;
	/** False when the zombies cannot get to the player, so the route ends as near as they get. */
	arrives: boolean;
}

export interface Fall {
	from: number;
	to: number;
	drop: number;
	/** A block that stands close to where the zombie lands. -1 for none. */
	nearBlock: number;
}

/** The way that zombies take when the open route gets too long: through a wall. */
export interface Shortcut {
	cells: number[];
	cost: number;
	breaks: number[];
	/** How much longer the open route can get before this one is cheaper. One step costs 1. */
	spare: number;
}

export interface RouteReport {
	/** The place where the player stands, after it is moved to a real floor. */
	goal: number;
	/** One route for each side, the cheapest first. */
	routes: Route[];
	/** Other ways that cost almost the same as the cheapest one. */
	others: Route[];
	/** Null when the main route breaks something already, or when nothing can be broken. */
	shortcut: Shortcut | null;
	/** Where a zombie falls when it is pushed off the cheapest route. The longest fall first. */
	falls: Fall[];
	/** From the landing place of the longest fall back to the player. */
	wayBack: Route | null;
	/** What the zombies hit when they cannot get to the player. */
	attacks: number[];
}

const OTHER_ROUTE_COUNT = 2;
/** Makes the cells of a known route look worse, so the next search finds another way. */
const USED_CELL_COST = 5;
const MAX_SHARED = 0.7;
const ALMOST = 1.5;
const ALMOST_EXTRA = 8;
/** A smaller drop than this is only a step. */
const MIN_FALL = 3;
const NEAR = 2;

export function findRoutes(grid: Grid, stage: Stage, data: GameData, spot: number, sides: Side[]): RouteReport | null {
	const map = new WalkMap(grid, stage, data);
	const goal = map.standNear(spot);
	if (goal === null || !sides.length) return null;

	const routes = sides.map((side) => routeFrom(map, startsOf(map, side), goal, side)).filter((route) => route !== null).sort(byArrivalThenCost);
	if (!routes.length) return null;
	const main = routes[0];
	const falls = main.arrives ? findFalls(map, main) : [];
	return {
		goal,
		routes,
		others: main.arrives ? findOthers(map, main, goal) : [],
		shortcut: main.arrives && !main.breaks.length ? findShortcut(map, main, sides.flatMap((side) => startsOf(map, side)), goal) : null,
		falls,
		wayBack: falls.length ? routeFrom(map, [falls[0].to], goal, main.side) : null,
		attacks: main.arrives ? [] : nearestBlocks(grid, main.cells.at(-1)!, goal),
	};
}

function findShortcut(map: WalkMap, main: Route, starts: number[], goal: number): Shortcut | null {
	const found = map.searchBreaking(starts, goal);
	if (!found) return null;
	const { cost, moves } = found;
	return { cost, cells: [moves[0].from, ...moves.map((move) => move.to)], breaks: moves.flatMap((move) => move.breaks), spare: Math.max(0, cost - main.cost) };
}

const byArrivalThenCost = (a: Route, b: Route): number => Number(b.arrives) - Number(a.arrives) || a.cost - b.cost;

/** The places along one edge of the plot. */
function startsOf(map: WalkMap, side: Side): number[] {
	const { size } = map.grid;
	const last = size - 1;
	const starts: number[] = [];
	for (let at = 0; at < size; at++) {
		const [x, y] = [[at, 0], [last, at], [at, last], [0, at]][side];
		const start = map.groundOf(indexOf(size, x, y, 0), GROUND);
		if (start !== null) starts.push(start);
	}
	return starts;
}

function routeFrom(map: WalkMap, starts: number[], goal: number, side: Side, extraCost?: Float32Array): Route | null {
	if (!starts.length) return null;
	const search = map.search(starts, goal, { extraCost });
	const arrives = search.costs[goal] < Infinity;
	const end = arrives ? goal : nearestReached(map, search.costs, goal);
	return toRoute(map.movesTo(search, end), end, search.costs[end], side, arrives, extraCost);
}

function toRoute(moves: Move[], end: number, cost: number, side: Side, arrives: boolean, extraCost?: Float32Array): Route {
	const extra = extraCost ? moves.reduce((sum, move) => sum + extraCost[move.to], 0) : 0;
	return {
		side,
		cells: moves.length ? [moves[0].from, ...moves.map((move) => move.to)] : [end],
		cost: cost - extra,
		breaks: moves.flatMap((move) => move.breaks),
		longestDrop: moves.reduce((most, move) => Math.max(most, move.drop), 0),
		arrives,
	};
}

/** The reached place that is closest to under the player. */
function nearestReached(map: WalkMap, costs: Float32Array, goal: number): number {
	const { size } = map.grid;
	const target = spotOf(size, goal);
	let best = -1;
	let bestScore = Infinity;
	costs.forEach((cost, index) => {
		if (cost === Infinity) return;
		const { x, y } = spotOf(size, index);
		const score = Math.hypot(x - target.x, y - target.y) + cost / 1000;
		if (score < bestScore) {
			bestScore = score;
			best = index;
		}
	});
	return best;
}

function findOthers(map: WalkMap, main: Route, goal: number): Route[] {
	const extraCost = new Float32Array(map.grid.cells.length);
	const known = [main];
	const starts = startsOf(map, main.side);
	for (let turn = 0; turn < OTHER_ROUTE_COUNT; turn++) {
		for (const index of known.at(-1)!.cells) extraCost[index] += USED_CELL_COST;
		const other = routeFrom(map, starts, goal, main.side, extraCost);
		if (!other?.arrives || other.cost > main.cost * ALMOST + ALMOST_EXTRA) break;
		if (known.some((route) => sharedPart(other, route) > MAX_SHARED)) break;
		known.push(other);
	}
	return known.slice(1);
}

function sharedPart(route: Route, other: Route): number {
	const cells = new Set(other.cells);
	return route.cells.filter((index) => cells.has(index)).length / route.cells.length;
}

function findFalls(map: WalkMap, route: Route): Fall[] {
	const { size } = map.grid;
	const found = new Map<number, Fall>();
	for (const from of route.cells) {
		const { x, y } = spotOf(size, from);
		for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
			if (x + dx < 0 || y + dy < 0 || x + dx >= size || y + dy >= size) continue;
			const to = map.landing(from + dy * size + dx);
			if (to === null) continue;
			const drop = Math.floor(from / map.layer) - Math.floor(to / map.layer);
			if (drop < MIN_FALL || (found.get(to)?.drop ?? 0) >= drop) continue;
			found.set(to, { from, to, drop, nearBlock: blockNear(map.grid, to) });
		}
	}
	return [...found.values()].sort((a, b) => b.drop - a.drop);
}

/** The closest block that a zombie can hit from a place. -1 for none. */
function blockNear(grid: Grid, feet: number): number {
	return blocksAround(grid, feet, NEAR)[0] ?? -1;
}

/** The blocks at the height of the feet and the head, the closest first. */
export function blocksAround(grid: Grid, feet: number, reach: number): number[] {
	const { size } = grid;
	const { x, y, z } = spotOf(size, feet);
	const found: { index: number; distance: number }[] = [];
	for (let level = z; level <= z + 1; level++) {
		for (let row = Math.max(0, y - reach); row <= Math.min(size - 1, y + reach); row++) {
			for (let column = Math.max(0, x - reach); column <= Math.min(size - 1, x + reach); column++) {
				const index = indexOf(size, column, row, level);
				if (index < grid.cells.length && isBlock(grid.cells[index])) found.push({ index, distance: Math.hypot(column - x, row - y) + (level - z) * 0.1 });
			}
		}
	}
	return found.sort((a, b) => a.distance - b.distance).map((block) => block.index);
}

/** With no way up, zombies hit what is near them and near the player. */
function nearestBlocks(grid: Grid, end: number, goal: number): number[] {
	const target = spotOf(grid.size, goal);
	const distance = (index: number) => {
		const { x, y } = spotOf(grid.size, index);
		return Math.hypot(x - target.x, y - target.y);
	};
	return blocksAround(grid, end, 6).sort((a, b) => distance(a) - distance(b)).slice(0, 4);
}
