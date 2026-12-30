// Changes the live part, and takes its roof, its doors and its ramps along.
import { isThing } from '../cell.ts';
import { GROUND, LAYERS, spotOf } from '../grid.ts';
import type { Grid } from '../grid.ts';
import { Plan } from './area.ts';
import { blocksOf } from './blocks.ts';
import { movePart, shiftPart, turnedPart, wayBack } from './change.ts';
import { connected } from './connect.ts';
import { hallBetween } from './hall.ts';
import { WAYS } from './lane.ts';
import { areasOf, fitBox, hasPlan } from './recipe.ts';
import type { Recipe } from './recipe.ts';
import type { Link } from './route.ts';
import { givesWay } from './legs.ts';
import { followRamp } from './stand.ts';
import { NO_CELLS, overlayOf, withCells } from './world.ts';
import type { Live, Rider } from './world.ts';

/** The base with a part in it, for a ramp that goes there. */
export const gridWith = (grid: Grid, recipe: Recipe): Grid => withCells(grid, overlayOf({ grid }, { id: 1, recipe, riders: [], supports: NO_CELLS }).cells);

/** Goes to the place where it is fixed, when that went somewhere else. A ramp finds a new way there. Without room, it stays as it is. */
function rerouted(rider: Rider, grid: Grid, link: Link): Rider {
	const { recipe } = rider;
	if (recipe.kind !== 'ramp') return { ...rider, recipe: withLadderDown(shiftPart(recipe, link.x - recipe.link!.x, link.y - recipe.link!.y, link.z - recipe.link!.z)) };
	const next = connected(grid, recipe, [link], recipe.sketch);
	return next ? { ...rider, recipe: fitBox(next) } : rider;
}

/** A ladder always starts at the ground. */
const withLadderDown = (recipe: Recipe): Recipe => (recipe.kind === 'ladder' ? { ...recipe, box: { ...recipe.box, z0: GROUND } } : recipe);

/** A new way between the two rooms. Null when there is none any more. */
function rehalled(rider: Rider, grid: Grid, room: Recipe): Rider | null {
	const { otherEnd, recipe } = rider;
	if (!otherEnd) return rider;
	const next = otherEnd.isStart ? hallBetween(grid, otherEnd.recipe, room, recipe) : hallBetween(grid, room, otherEnd.recipe, recipe);
	return next && { ...rider, recipe: next };
}

/** A thing in a room keeps its distance to the nearest wall. */
const nearShift = (at: number, low: number, high: number, nextLow: number, nextHigh: number): number => (at - low <= high - at ? nextLow - low : nextHigh - high);

/** Roofs, ramps and doors go along when their host gets another size. */
function fitRider(grid: Grid, rider: Rider, before: Recipe, after: Recipe): Rider | null {
	const [from, to] = [before.box, after.box];
	const { recipe, fit } = rider;
	if (recipe.kind === 'hall') return rehalled(rider, gridWith(grid, after), after);
	if (before.kind === 'ramp') return { ...rider, recipe: followRamp(grid.size, recipe, before, after) };
	if (fit === 'top') return { ...rider, recipe: fitBox({ ...recipe, areas: after.areas, box: { ...to, z0: to.z1 + 1, z1: to.z1 + 1 } }) };
	const shiftOf = (at: { x: number; y: number }) => ({
		x: at.x === from.x0 ? to.x0 - from.x0 : at.x === from.x1 ? to.x1 - from.x1 : 0,
		y: at.y === from.y0 ? to.y0 - from.y0 : at.y === from.y1 ? to.y1 - from.y1 : 0,
	});
	if (fit === 'way') {
		const { link } = recipe;
		if (!link) return rider;
		const wall = { x: link.x + WAYS[link.turn][0], y: link.y + WAYS[link.turn][1] };
		const shift = shiftOf(wall);
		const z = link.z === from.z1 + 1 ? to.z1 + 1 : link.z + to.z0 - from.z0;
		if (!shift.x && !shift.y && z === link.z) return rider;
		return rerouted(rider, gridWith(grid, after), { ...link, x: link.x + shift.x, y: link.y + shift.y, z });
	}
	if (fit === 'in') return { ...rider, recipe: movePart(grid.size, recipe, nearShift(recipe.box.x0, from.x0, from.x1, to.x0, to.x1), nearShift(recipe.box.y0, from.y0, from.y1, to.y0, to.y1), recipe.box.z0 > from.z1 ? to.z1 - from.z1 : to.z0 - from.z0) };
	const shift = shiftOf({ x: recipe.box.x0, y: recipe.box.y0 });
	return { ...rider, recipe: movePart(grid.size, recipe, shift.x, shift.y, to.z0 - from.z0) };
}

/** A door in a wall that is gone goes too. */
function hasWall({ recipe, fit }: Rider, host: Recipe): boolean {
	const cell = { x: recipe.box.x0, y: recipe.box.y0 };
	const plan = Plan.of(areasOf(host));
	return fit !== 'side' || !hasPlan(host.kind) || (plan.has(cell.x, cell.y) && plan.isRim(cell));
}

export const resized = (grid: Grid, live: Live, recipe: Recipe): Live => ({ ...live, recipe, source: null, riders: live.riders.map((rider) => fitRider(grid, rider, live.recipe, recipe)).filter((rider) => rider !== null).filter((rider) => hasWall(rider, recipe)) });

/** Puts a part on legs of this height, or back on what is under it. */
export function onStilts(grid: Grid, live: Live, height: number): Live {
	const { box } = live.recipe;
	const next = moved(grid, live, 0, 0, restOf(grid, live) + height - box.z0);
	return { ...next, recipe: { ...next.recipe, hasLegs: height > 0 || undefined }, supports: NO_CELLS, source: null };
}

/** How high the legs are. 0 for a part that stands on something. */
export const stiltsOf = (grid: Grid, live: Live): number => (live.recipe.hasLegs ? Math.max(0, live.recipe.box.z0 - restOf(grid, live)) : 0);

/** A ramp to a part that moves finds a new way. A ramp that moves itself lets go. */
export function moved(grid: Grid, live: Live, dx: number, dy: number, dz: number): Live {
	const { size } = grid;
	const own = movePart(size, live.recipe, dx, dy, dz);
	const [x, y, z] = [own.box.x0 - live.recipe.box.x0, own.box.y0 - live.recipe.box.y0, own.box.z0 - live.recipe.box.z0];
	if (!x && !y && !z) return live;
	const recipe = own.link ? { ...own, link: undefined, from: undefined, sketch: undefined } : own;
	const riders = live.riders.map((rider) => {
		const { link } = rider.recipe;
		if (rider.recipe.kind === 'hall') return rehalled(rider, gridWith(grid, recipe), recipe);
		if (rider.fit === 'way' && link) return rerouted(rider, gridWith(grid, recipe), { ...link, x: link.x + x, y: link.y + y, z: link.z + z });
		return { ...rider, recipe: movePart(size, rider.recipe, x, y, z) };
	}).filter((rider) => rider !== null);
	return { ...live, recipe, riders, host: own.link ? null : live.host, from: own.link ? null : live.from, supports: NO_CELLS, source: null };
}

/** A quarter turn to the right, with all that goes along. Everything moves back onto the plot by the same amount. */
export function turned(grid: Grid, live: Live): Live {
	const { size } = grid;
	const { x0, x1, y0, y1 } = live.recipe.box;
	const center = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
	const recipe = turnedPart(live.recipe, center);
	const back = wayBack(size, recipe.box);
	const place = (part: Recipe) => shiftPart(part, back.x, back.y, 0);
	const placed = place(recipe);
	const riders = live.riders.map((rider) => (rider.recipe.kind === 'hall' ? rehalled(rider, gridWith(grid, placed), placed) : { ...rider, recipe: place(turnedPart(rider.recipe, center)) })).filter((rider) => rider !== null);
	return { ...live, recipe: placed, riders, supports: NO_CELLS, source: null };
}

/** The level where a part lands: as low as it can go without a block in a block. It goes over traps and takes their place. */
export function restOf(grid: Grid, live: Live): number {
	const layer = grid.size ** 2;
	const bottom = live.recipe.box.z0;
	const own = [live, ...live.riders.filter(({ fit, recipe }) => fit === 'top' || fit === 'side' || recipe.kind === 'stand')];
	const lowest = new Map<number, number>();
	for (const { recipe } of own) for (const index of blocksOf(grid.size, recipe).keys()) {
		const { z } = spotOf(grid.size, index);
		// The floor of a room is not needed on top of another part, and nothing below it is in the way.
		if (z < bottom) continue;
		lowest.set(index % layer, Math.min(lowest.get(index % layer) ?? LAYERS, z - bottom));
	}
	let rest = GROUND;
	for (const [column, offset] of lowest) {
		for (let z = LAYERS - 1; z >= rest + offset; z--) {
			const cell = grid.cells[z * layer + column];
			if (!isThing(cell) || givesWay(cell)) continue;
			rest = z + 1 - offset;
			break;
		}
	}
	return rest;
}
