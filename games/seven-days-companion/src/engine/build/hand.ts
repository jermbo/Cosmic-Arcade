// What the player can have in the hand, and what one click or one drag with it makes.
import { FITTINGS, SHAPES } from '../../config/blocks.ts';
import { turnToward } from '../aim.ts';
import type { Ray } from '../aim.ts';
import { block, EMPTY, firstMaterial, isBlock, isThing, lastMaterial, withTurn } from '../cell.ts';
import type { Part as Cut } from '../edit.ts';
import { GROUND, indexOf, isInside, LAYERS, spotOf } from '../grid.ts';
import type { Box, Grid, Spot } from '../grid.ts';
import { isSticky } from '../orient.ts';
import type { Point } from '../solids.ts';
import { boundsOfRects, rectsOf } from './area.ts';
import type { Rect } from './area.ts';
import { axisOf, boxBetween, boxOf, cellOnSheet } from './box.ts';
import { turnOfWay, WAYS } from './lane.ts';
import type { Bend } from './lane.ts';
import type { PathEdge } from '../path.ts';
import { climbStyleOf, fitBox, nameOf } from './recipe.ts';
import type { Kind, Recipe } from './recipe.ts';

export type HeldPart = Exclude<Kind, 'block' | 'group'>;
export type Held = { kind: HeldPart } | { kind: 'block'; shape: number } | { kind: 'block'; fitting: number } | { kind: 'earth' } | { kind: 'plates' } | { kind: 'saved'; part: Cut };

export interface Hand {
	held: Held;
	/** The block, the fitting or the earth in the hand. For a part, a full block of its material. */
	cell: number;
	turn: number;
	isHollow: boolean;
	mirror?: { x: boolean; y: boolean };
	/** What is next to a ramp, and next to a hallway. */
	edge: PathEdge;
	hallEdge: PathEdge;
	/** A new part starts as large as the last one. */
	wallHeight: number;
	rampWidth: number;
	pitDepth: number;
	styleOf: (kind: Kind) => string;
}

/** What the pointer is on: a block or the earth, the free cell in front of it, and the side between the two. */
export interface Target {
	index: number;
	next: number | null;
	side: Point;
}

export const TOP: Point = [0, 0, 1];
const MAX_FLOOD = 900;
const isWallSide = (side: Point) => side[2] === 0;

export function heldName(held: Held): string {
	if (held.kind === 'earth') return 'Earth';
	if (held.kind === 'plates') return 'Plates';
	if (held.kind === 'saved') return held.part.name;
	if (held.kind !== 'block') return nameOf(held.kind);
	return 'fitting' in held ? FITTINGS[held.fitting].name : SHAPES[held.shape].name;
}
export const isSameHeld = (a: Held, b: Held): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The line that this hand paints. A single ramp or stair paints a ramp too. */
export function lineOf({ held, styleOf }: Hand): { kind: 'ramp' | 'wall'; style: string } | null {
	if (held.kind === 'ramp' || held.kind === 'wall') return { kind: held.kind, style: styleOf(held.kind) };
	const style = 'shape' in held ? climbStyleOf(held.shape) : null;
	return style ? { kind: 'ramp', style } : null;
}

export function recipeOf(hand: Hand, kind: Kind, box: Box, more: Partial<Recipe> = {}): Recipe {
	const cell = isBlock(hand.cell) ? block(firstMaterial(hand.cell), 0, 0, lastMaterial(hand.cell)) : block(0);
	return fitBox({ kind, box, cell, turn: hand.turn, style: hand.styleOf(kind), axis: 2, isHollow: false, mirror: hand.mirror, ...more });
}

export function lineRecipe(hand: Hand, kind: 'ramp' | 'wall', style: string, points: Bend[]): Recipe {
	const low = points[0].z;
	const isWall = kind === 'wall';
	const box = { ...boxOf(points[0]), z1: isWall ? Math.min(LAYERS - 1, low + hand.wallHeight - 1) : low };
	return recipeOf(hand, kind, box, { style, points, width: isWall ? 1 : hand.rampWidth, edge: isWall ? undefined : hand.edge });
}

const isAir = (grid: Grid, index: number) => !isThing(grid.cells[index]);

/** The top of what stands here, from this cell up. */
function topOf(grid: Grid, index: number): number {
	const layer = grid.size ** 2;
	let top = index;
	while (top + layer < grid.cells.length && !isAir(grid, top + layer)) top += layer;
	return spotOf(grid.size, top).z;
}

/** The lowest free cell from here down. */
function dropDown(grid: Grid, { x, y, z }: Spot): number {
	let low = z;
	while (low > GROUND && isAir(grid, indexOf(grid.size, x, y, low - 1))) low--;
	return low;
}

/** A door goes down to the floor of the room behind it, or else to the floor in front of it. It never leaves its wall. */
function dropToFloor(grid: Grid, { x, y, z }: Spot, side: Point): number {
	const inside = { x: x - side[0], y: y - side[1], z };
	const hasRoom = isInside(grid.size, inside.x, inside.y) && isAir(grid, indexOf(grid.size, inside.x, inside.y, z));
	const floor = dropDown(grid, hasRoom ? inside : { x: x + side[0], y: y + side[1], z });
	let low = z;
	while (low > floor && !isAir(grid, indexOf(grid.size, x, y, low - 1))) low--;
	return low;
}

/** The flat place that the pointer is on: all free cells next to each other with a block under them. */
function flatAround(grid: Grid, { x, y, z }: Spot): Rect[] | null {
	const { size } = grid;
	const layer = size * size;
	const isFlat = (index: number) => isAir(grid, index) && index >= layer && !isAir(grid, index - layer);
	const start = indexOf(size, x, y, z);
	if (!isFlat(start)) return null;
	const found = new Set([start]);
	for (const index of found) {
		if (found.size > MAX_FLOOD) return null;
		const spot = spotOf(size, index);
		for (const [dx, dy] of WAYS) if (isInside(size, spot.x + dx, spot.y + dy) && isFlat(index + dy * size + dx)) found.add(index + dy * size + dx);
	}
	return rectsOf([...found].map((index) => spotOf(size, index)));
}

/** A box with this cell in its middle, on the plot. */
function around(size: number, { x, y, z }: Spot, width: number, depth: number, height = 1): Box {
	const keep = (low: number, length: number) => Math.max(0, Math.min(size - length, low));
	const [x0, y0] = [keep(x - (width >> 1), width), keep(y - (depth >> 1), depth)];
	return { x0, y0, z0: z, x1: x0 + width - 1, y1: y0 + depth - 1, z1: Math.min(LAYERS - 1, z + height - 1) };
}

/** A pit starts right under the place that was clicked. */
const pitUnder = (box: Box, depth: number): Box => ({ ...box, z1: Math.min(GROUND, box.z0) - 1, z0: Math.max(0, Math.min(GROUND, box.z0) - depth) });

function blockRecipe(hand: Hand, box: Box, side: Point): Recipe {
	const { held, cell } = hand;
	const tall = 'fitting' in held ? FITTINGS[held.fitting].tall : 1;
	const turned = isThing(cell) && isSticky(cell) ? turnToward(side) : null;
	return { kind: 'block', box: { ...box, z1: Math.max(box.z1, Math.min(LAYERS - 1, box.z0 + tall - 1)) }, cell: turned === null ? cell : withTurn(cell, turned), turn: 0, style: '', axis: axisOf(side), isHollow: hand.isHollow, mirror: hand.mirror };
}

function savedRecipe(hand: Hand, size: number, part: Cut, spot: Spot): Recipe {
	return recipeOf(hand, 'group', around(size, spot, part.width, part.depth, part.height), { cut: part, turn: 0, style: '' });
}

/** What a click or a tap makes here. Null when it needs a drag, or when there is no room. */
export function clickRecipe(grid: Grid, hand: Hand, target: Target, isTouch: boolean): Recipe | null {
	const { size } = grid;
	const { side } = target;
	const { held } = hand;
	const { kind } = held;
	const onThing = !isAir(grid, target.index);
	const hit = spotOf(size, target.index);
	if (kind === 'plates' || kind === 'hall' || kind === 'stand') return null;
	if (kind === 'door' || kind === 'window') {
		// On a wall, it makes its own hole.
		if (onThing && isWallSide(side)) {
			const z = kind === 'door' ? dropToFloor(grid, hit, side) : hit.z;
			return recipeOf(hand, kind, boxOf({ ...hit, z }), { turn: turnOfWay(side[0], side[1]) });
		}
		return target.next === null ? null : recipeOf(hand, kind, boxOf(spotOf(size, target.next)));
	}
	if (target.next === null) return null;
	const spot = spotOf(size, target.next);
	switch (kind) {
		case 'ladder':
			if (!onThing || !isWallSide(side)) return recipeOf(hand, kind, around(size, spot, 1, 1, hand.wallHeight));
			return recipeOf(hand, kind, { ...boxOf(spot), z0: dropDown(grid, spot), z1: topOf(grid, target.index) }, { turn: turnToward(side) ?? hand.turn });
		case 'pillar': {
			const z0 = dropDown(grid, spot);
			const roof = Array.from({ length: LAYERS - z0 }, (_, up) => z0 + up).find((z) => !isAir(grid, indexOf(size, spot.x, spot.y, z)));
			return recipeOf(hand, kind, { ...boxOf(spot), z0, z1: roof ? Math.max(z0, roof - 1) : Math.min(LAYERS - 1, z0 + hand.wallHeight - 1) });
		}
		case 'roof':
		case 'fence': {
			const flat = flatAround(grid, spot);
			if (flat) return recipeOf(hand, kind, { ...boxOf(spot), ...boundsOfRects(flat) }, { areas: flat.length > 1 ? flat : undefined });
			return recipeOf(hand, kind, kind === 'roof' ? around(size, spot, 5, 5) : around(size, spot, 3, 1), { turn: 0 });
		}
		case 'pit':
			return spot.z > GROUND ? null : recipeOf(hand, kind, pitUnder(around(size, spot, isTouch ? 3 : 1, isTouch ? 3 : 1), hand.pitDepth));
		case 'saved':
			return savedRecipe(hand, size, held.part, spot);
		case 'block':
			return blockRecipe(hand, boxOf(spot), side);
		case 'earth':
			return spot.z < GROUND ? blockRecipe(hand, boxOf(spot), side) : null;
		case 'room':
			return isTouch ? recipeOf(hand, kind, around(size, spot, 5, 5, hand.wallHeight + 1)) : null;
		default:
			return isTouch ? recipeOf(hand, 'floor', around(size, spot, 3, 3)) : null;
	}
}

/** What a drag from one cell to another makes. Null when this part does not grow with a drag. */
export function dragRecipe(grid: Grid, hand: Hand, start: Spot, side: Point, ray: Ray): Recipe | null {
	const { size } = grid;
	const { held } = hand;
	const { kind } = held;
	const isFlatPart = kind !== 'window' && kind !== 'block' && kind !== 'earth';
	const end = cellOnSheet(size, ray, start, isFlatPart ? TOP : side);
	if (!end) return null;
	const box = boxBetween(start, end);
	switch (kind) {
		case 'room':
			return recipeOf(hand, kind, { ...box, z1: Math.min(LAYERS - 1, box.z0 + hand.wallHeight) });
		case 'window':
			return recipeOf(hand, kind, box, { turn: isWallSide(side) ? turnOfWay(side[0], side[1]) : hand.turn });
		case 'pillar':
			return recipeOf(hand, kind, { ...box, z1: Math.min(LAYERS - 1, box.z0 + hand.wallHeight - 1) });
		case 'pit':
			return start.z > GROUND ? null : recipeOf(hand, kind, pitUnder(box, hand.pitDepth));
		case 'saved':
			return savedRecipe(hand, size, held.part, end);
		case 'block':
		case 'earth':
			return blockRecipe(hand, box, side);
		case 'floor':
		case 'roof':
		case 'fence':
			return recipeOf(hand, kind, box);
		default:
			return null;
	}
}

/** Earth has no material, so its cell is empty. */
export const EARTH_CELL = EMPTY;
