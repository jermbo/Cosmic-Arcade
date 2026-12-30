// The base as parts: what belongs to which part, and what the part in the hand changes in the blocks.
import { DOOR, SHAPES } from '../../config/blocks.ts';
import { block, DUG, EMPTY, firstMaterial, fittingOf, isBlock, isFitting, isThing, lastMaterial, shapeOf } from '../cell.ts';
import { airAt, copyGrid, GROUND, indexOf, isInside, resizeGrid, moveIndex, spotOf } from '../grid.ts';
import type { Grid } from '../grid.ts';
import { finished } from '../growth.ts';
import { blocksOf } from './blocks.ts';
import { finishedPart, isOnPlot, shiftPart } from './change.ts';
import { joinCorners } from './corners.ts';
import { givesWay, isTrap, legsOf } from './legs.ts';
import { isOneCopy, isWay, replaces } from './recipe.ts';
import type { Fit, Recipe } from './recipe.ts';
import { isInFront } from './stand.ts';
import { doorsOf, openingsOf, walkwayOf } from './walkway.ts';

/** A part that goes along with the live one. */
export interface Rider {
	id: number;
	recipe: Recipe;
	fit: Fit;
	/** For a hallway: the room at its other end, and if it starts there. */
	otherEnd?: { id: number; recipe: Recipe; isStart: boolean };
}
/** A part that is in the base. */
export interface Built {
	recipe: Recipe;
	host: number | null;
	fit: Fit;
	/** For a hallway: the room where it starts. It ends at its host. */
	from?: number | null;
}
export interface PartMap {
	/** The part that each cell belongs to. 0 is none. */
	owner: Uint16Array;
	built: ReadonlyMap<number, Built>;
}
/** The blocks, and the parts that made them. */
export interface World extends PartMap {
	grid: Grid;
}
/** The part that the player works on. A new part, a part that they tap again and a group are all the same thing. */
export interface Live {
	id: number;
	recipe: Recipe;
	riders: Rider[];
	host: number | null;
	fit: Fit;
	from?: number | null;
	/** The pillars that hold it. */
	supports: ReadonlyMap<number, number>;
	/** The base as it was before the player picked this up. As long as nothing changes, it goes back to exactly this. */
	source: World | null;
}
export interface State {
	/** The base without the live part. */
	world: World;
	live: Live | null;
}

export const noParts = (grid: Grid): PartMap => ({ owner: new Uint16Array(grid.cells.length), built: new Map() });
export const NO_CELLS: ReadonlyMap<number, number> = new Map();

export interface Overlay {
	cells: Map<number, number>;
	/** The cells of the part itself, by the id of the part or its rider. */
	owned: Map<number, number>;
}

/** Doors, windows and groups take the place of what is there, and so does the front of a fighting spot. */
const takesPlace = (size: number, recipe: Recipe, index: number): boolean => replaces(recipe.kind) || (recipe.kind === 'stand' && isInFront(recipe, spotOf(size, index)));

/** What the live part changes in the world: its blocks, its legs, the corners that it makes, the fence that it opens, and its pillars. */
export function overlayOf({ grid }: Pick<World, 'grid'>, live: Pick<Live, 'id' | 'recipe' | 'riders' | 'supports'>): Overlay {
	const cells = new Map<number, number>();
	const owned = new Map<number, number>();
	const at = (index: number) => cells.get(index) ?? grid.cells[index];
	const all = [live, ...live.riders];
	for (const { id, recipe } of all) {
		for (const [index, cell] of blocksOf(grid.size, recipe)) {
			// Walls go over spikes and torches. Nothing else goes away.
			if (isThing(at(index)) && !givesWay(at(index)) && !takesPlace(grid.size, recipe, index)) continue;
			cells.set(index, cell);
			owned.set(index, cell === EMPTY ? 0 : id);
		}
	}
	// A leg goes down to the ground, or to the first thing under it. It never stands on a way.
	const ways = new Set(all.flatMap(({ recipe }) => walkwayOf(grid.size, recipe)));
	for (const { id, recipe } of all) {
		const material = blockOf(recipe);
		for (const { x, y, top } of legsOf(recipe)) {
			const leg: number[] = [];
			for (let z = top; z >= GROUND; z--) {
				const index = indexOf(grid.size, x, y, z);
				if (isThing(at(index)) && !givesWay(at(index))) break;
				leg.push(index);
			}
			if (leg.some((index) => ways.has(index))) continue;
			for (const index of leg) {
				cells.set(index, material);
				owned.set(index, id);
			}
		}
	}
	// A ramp makes the door where it arrives, in a wall that has none yet. A hallway makes a hole at both ends.
	for (const { id, recipe } of all) {
		for (const door of doorsOf(grid.size, recipe)) {
			if ([...door.keys()].some((index) => isFitting(at(index)) && fittingOf(at(index)) === DOOR)) continue;
			for (const [index, cell] of door) {
				cells.set(index, cell);
				owned.set(index, cell === EMPTY ? 0 : id);
			}
		}
	}
	const after = withCells(grid, cells);
	for (const { recipe } of all) {
		for (const index of openingsOf(after, recipe)) {
			cells.set(index, airAt(grid.size, index));
			owned.set(index, 0);
		}
	}
	if (live.recipe.kind !== 'group' && !isWay(live.recipe.kind)) for (const [index, cell] of joinCorners(after, owned.keys())) cells.set(index, cell);
	for (const [index, cell] of live.supports) {
		if (isThing(at(index))) continue;
		cells.set(index, cell);
		owned.set(index, live.id);
	}
	return { cells, owned };
}

/** A full block of what a part is made of. */
const blockOf = ({ cell }: Recipe): number => (isBlock(cell) ? block(firstMaterial(cell), 0, 0, lastMaterial(cell)) : block(0));

export function withCells(grid: Grid, cells: ReadonlyMap<number, number>): Grid {
	const next = copyGrid(grid);
	for (const [index, cell] of cells) next.cells[index] = cell;
	return next;
}

/** A ramp with a start and no way after it is nothing yet. */
export const isOnlyStart = ({ kind, points }: Recipe): boolean => (kind === 'ramp' || kind === 'wall') && points?.length === 1;

/** The world with the live part in it. */
export function settled({ world, live }: State): World {
	if (!live) return world;
	if (live.source) return live.source;
	if (live.recipe.kind === 'ramp' && isOnlyStart(live.recipe)) return world;
	const { cells, owned } = overlayOf(world, live);
	const owner = world.owner.slice();
	for (const [index, id] of owned) owner[index] = id;
	const built = new Map(world.built);
	const members = live.recipe.kind === 'group' && isOneCopy(live.recipe) && !live.recipe.mirror ? live.recipe.members : undefined;
	if (members) {
		for (const { id, recipe, host, fit, from } of members.parts) built.set(id, { recipe, host, fit, from });
		for (const [index, id] of owned) if (id === live.id) owner[index] = memberAt(world.grid.size, live.recipe, index);
	} else built.set(live.id, { recipe: live.recipe, host: live.host, fit: live.fit, from: live.from });
	for (const { id, recipe, fit, otherEnd } of live.riders) built.set(id, { recipe, fit, host: otherEnd && !otherEnd.isStart ? otherEnd.id : live.id, from: otherEnd && (otherEnd.isStart ? otherEnd.id : live.id) });
	return { grid: withCells(world.grid, cells), owner, built };
}

/** Which whole part of a group a cell belongs to. 0 for a single block, and for a pillar under the group. */
function memberAt(size: number, { box, cut, members }: Recipe, index: number): number {
	const { x, y, z } = spotOf(size, index);
	const isInBox = x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1 && z >= box.z0 && z <= box.z1;
	return isInBox ? members!.owners[((z - box.z0) * cut!.depth + y - box.y0) * cut!.width + x - box.x0] : 0;
}

/** Takes blocks away. A pit that goes away is earth again. */
export function without(world: World, isGone: (index: number, owner: number) => boolean): World {
	const grid = copyGrid(world.grid);
	const owner = world.owner.slice();
	owner.forEach((id, index) => {
		if (!isGone(index, id)) return;
		if (isThing(grid.cells[index])) grid.cells[index] = airAt(grid.size, index);
		else if (id && grid.cells[index] === DUG) grid.cells[index] = EMPTY;
		owner[index] = 0;
	});
	return { grid, owner, built: world.built };
}

/** Parts that lost a block are not that part any more. Their other blocks stay, as single blocks. */
export function withBroken(world: World, broken: ReadonlySet<number>): World {
	if (![...broken].some((id) => world.built.has(id))) return world;
	const built = new Map<number, Built>();
	for (const [id, part] of world.built) if (!broken.has(id)) built.set(id, { ...part, host: part.host !== null && broken.has(part.host) ? null : part.host, from: part.from && broken.has(part.from) ? null : part.from });
	return { grid: world.grid, owner: world.owner.map((id) => (broken.has(id) ? 0 : id)), built };
}

export function withoutCells(world: World, gone: ReadonlySet<number>): World {
	const broken = new Set([...gone].map((index) => world.owner[index]).filter(Boolean));
	return withBroken(without(world, (index) => gone.has(index)), broken);
}

/** Other tools give back only blocks. The parts that they did not touch stay parts. */
export function withGrid(world: World, grid: Grid): World {
	const broken = new Set<number>();
	grid.cells.forEach((cell, index) => cell !== world.grid.cells[index] && world.owner[index] && broken.add(world.owner[index]));
	return { ...withBroken(world, broken), grid };
}

export function withSupports(world: World, supports: ReadonlyMap<number, number>, id: number): World {
	const free = new Map([...supports].filter(([index]) => !isThing(world.grid.cells[index])));
	const owner = world.owner.slice();
	for (const index of free.keys()) owner[index] = id;
	return { ...world, grid: withCells(world.grid, free), owner };
}

/** The same base in the middle of a plot of another size. A part that does not fit any more falls apart. */
export function resizedWorld(world: World, size: number): World {
	const from = world.grid.size;
	const { grid } = resizeGrid(world.grid, size);
	const owner = new Uint16Array(grid.cells.length);
	world.owner.forEach((id, index) => {
		const place = id ? moveIndex(index, from, size) : null;
		if (place !== null) owner[place] = id;
	});
	const shift = (size - from) >> 1;
	const built = new Map([...world.built].map(([id, part]) => [id, { ...part, recipe: shiftPart(part.recipe, shift, shift, 0) }]));
	const broken = new Set([...built].filter(([, { recipe }]) => !isOnPlot(size, recipe.box)).map(([id]) => id));
	return withBroken({ grid, owner, built }, broken);
}

/** The base when all of its upgrades are done. */
export const finishedWorld = ({ grid, owner, built }: World): World => ({ grid: finished(grid), owner, built: new Map([...built].map(([id, part]) => [id, { ...part, recipe: finishedPart(part.recipe) }])) });

const NEXT_TO = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/** All cells that a walk from `start` reaches, from block to block. */
function reach(grid: Grid, start: number, belongs: (cell: number) => boolean): Set<number> {
	const found = new Set([start]);
	for (const index of found) {
		const { x, y, z } = spotOf(grid.size, index);
		for (const [dx, dy, dz] of NEXT_TO) {
			if (!isInside(grid.size, x + dx, y + dy, z + dz)) continue;
			const next = indexOf(grid.size, x + dx, y + dy, z + dz);
			if (isThing(grid.cells[next]) && belongs(grid.cells[next])) found.add(next);
		}
	}
	return found;
}

/** The same material and the same family of shapes, or the same fitting. */
const familyOf = (cell: number) => (isBlock(cell) ? `${firstMaterial(cell)} ${SHAPES[shapeOf(cell)].group === 'basic' ? 'basic' : shapeOf(cell)}` : `fitting ${fittingOf(cell)}`);

export interface Choice {
	id: number | null;
	cells: Set<number>;
}

/** What a click can take here, from large to small: the part or the whole building, then blocks of one kind, then one block. */
export function choicesAt({ grid, owner, built }: World, index: number): Choice[] {
	const cell = grid.cells[index];
	const one = { id: null, cells: new Set([index]) };
	const id = owner[index];
	if (built.has(id)) {
		const cells = new Set<number>();
		owner.forEach((other, at) => other === id && cells.add(at));
		return isThing(cell) ? [{ id, cells }, one] : [{ id, cells }];
	}
	const kind = { id: null, cells: reach(grid, index, (other) => familyOf(other) === familyOf(cell)) };
	// A field of spikes next to a wall is not a part of the building.
	return isTrap(cell) ? [kind, one] : [{ id: null, cells: reach(grid, index, (other) => !isTrap(other)) }, kind, one];
}
