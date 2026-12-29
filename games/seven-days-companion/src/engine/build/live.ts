// Changes the live part, and takes its roof, its doors and its ramps along.
import { isThing } from '../cell.ts';
import { GROUND, LAYERS, spotOf } from '../grid.ts';
import type { Grid } from '../grid.ts';
import { Plan } from './area.ts';
import { blocksOf } from './blocks.ts';
import { movePart, shiftPart, turnedPart, wayBack } from './change.ts';
import { connected } from './connect.ts';
import { WAYS } from './lane.ts';
import { areasOf, fitBox, hasPlan } from './recipe.ts';
import type { Recipe } from './recipe.ts';
import type { Link } from './route.ts';
import { isTrap, NO_CELLS, withCells } from './world.ts';
import type { Live, Rider } from './world.ts';

/** The base with a part in it, for a ramp that goes there. */
export const gridWith = (grid: Grid, recipe: Recipe): Grid => withCells(grid, blocksOf(grid.size, recipe));

/** Finds the ramp again when the place where it arrives went somewhere else. Without room, it stays as it is. */
function rerouted(rider: Rider, grid: Grid, link: Link): Rider {
	const next = connected(grid, rider.recipe, [link], rider.recipe.sketch);
	return next ? { ...rider, recipe: fitBox(next) } : rider;
}

/** Roofs, ramps and doors go along when their host gets another size. */
function fitRider(grid: Grid, rider: Rider, before: Recipe, after: Recipe): Rider {
	const [from, to] = [before.box, after.box];
	const { recipe, fit } = rider;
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
	const shift = shiftOf({ x: recipe.box.x0, y: recipe.box.y0 });
	return { ...rider, recipe: movePart(grid.size, recipe, shift.x, shift.y, to.z0 - from.z0) };
}

/** A door in a wall that is gone goes too. */
function hasWall({ recipe, fit }: Rider, host: Recipe): boolean {
	const cell = { x: recipe.box.x0, y: recipe.box.y0 };
	const plan = Plan.of(areasOf(host));
	return fit !== 'side' || !hasPlan(host.kind) || (plan.has(cell.x, cell.y) && plan.isRim(cell));
}

export const resized = (grid: Grid, live: Live, recipe: Recipe): Live => ({ ...live, recipe, source: null, riders: live.riders.map((rider) => fitRider(grid, rider, live.recipe, recipe)).filter((rider) => hasWall(rider, recipe)) });

/** A ramp to a part that moves finds a new way. A ramp that moves itself lets go. */
export function moved(grid: Grid, live: Live, dx: number, dy: number, dz: number): Live {
	const { size } = grid;
	const own = movePart(size, live.recipe, dx, dy, dz);
	const [x, y, z] = [own.box.x0 - live.recipe.box.x0, own.box.y0 - live.recipe.box.y0, own.box.z0 - live.recipe.box.z0];
	if (!x && !y && !z) return live;
	const recipe = own.link ? { ...own, link: undefined, sketch: undefined } : own;
	const riders = live.riders.map((rider) => {
		const { link } = rider.recipe;
		if (rider.fit === 'way' && link) return rerouted(rider, gridWith(grid, recipe), { ...link, x: link.x + x, y: link.y + y, z: link.z + z });
		return { ...rider, recipe: movePart(size, rider.recipe, x, y, z) };
	});
	return { ...live, recipe, riders, host: own.link ? null : live.host, supports: NO_CELLS, source: null };
}

/** A quarter turn to the right, with all that goes along. Everything moves back onto the plot by the same amount. */
export function turned(size: number, live: Live): Live {
	const { x0, x1, y0, y1 } = live.recipe.box;
	const center = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
	const recipe = turnedPart(live.recipe, center);
	const back = wayBack(size, recipe.box);
	const place = (part: Recipe) => shiftPart(part, back.x, back.y, 0);
	return { ...live, recipe: place(recipe), riders: live.riders.map((rider) => ({ ...rider, recipe: place(turnedPart(rider.recipe, center)) })), supports: NO_CELLS, source: null };
}

/** The level where a part lands: as low as it can go without a block in a block. It goes over traps and takes their place. */
export function restOf(grid: Grid, live: Live): number {
	const layer = grid.size ** 2;
	const bottom = live.recipe.box.z0;
	const lowest = new Map<number, number>();
	for (const { recipe } of [live, ...live.riders]) for (const index of blocksOf(grid.size, recipe).keys()) {
		const { z } = spotOf(grid.size, index);
		// The floor of a room is not needed on top of another part.
		if (z < bottom) continue;
		lowest.set(index % layer, Math.min(lowest.get(index % layer) ?? LAYERS, z - bottom));
	}
	let rest = GROUND;
	for (const [column, offset] of lowest) {
		for (let z = LAYERS - 1; z >= rest + offset; z--) {
			const cell = grid.cells[z * layer + column];
			if (!isThing(cell) || isTrap(cell)) continue;
			rest = z + 1 - offset;
			break;
		}
	}
	return rest;
}
