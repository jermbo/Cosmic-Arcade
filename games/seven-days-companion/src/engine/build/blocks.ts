// From a recipe to blocks: what each kind of part is made of.
import { DOOR, LADDER, POLE, RAMP, TORCH } from '../../config/blocks.ts';
import { block, DUG, firstMaterial, fitting, isBlock, isThing, lastMaterial } from '../cell.ts';
import { GROUND, indexOf, isInside } from '../grid.ts';
import type { Box, Spot } from '../grid.ts';
import { Plan } from './area.ts';
import { sizeOf } from './box.ts';
import { acrossOf, landingsOf, opposite, stepsOf, WAYS } from './lane.ts';
import { withMirrored } from './mirror.ts';
import { areasOf, isGable, laneOf, shapeId } from './recipe.ts';
import type { Kind, Recipe } from './recipe.ts';
import { makeGableRoof, makeHipRoof } from './roof.ts';
import { addRampSides } from './ramp-sides.ts';
import { makeStand } from './stand.ts';

const STAIRS = shapeId('stairs');
const GENTLE_LOW = shapeId('gentle-low');
const GENTLE_HIGH = shapeId('gentle-high');
/** The most blocks between two pillars of a row. */
const PILLAR_GAP = 4;

/** Collects the blocks of one part. */
export class Mold {
	readonly cells = new Map<number, number>();
	private readonly size: number;
	private readonly first: number;
	private readonly last: number;

	/** `cell` is a block with the materials that the part is made of. */
	constructor(size: number, cell: number) {
		this.size = size;
		this.first = isBlock(cell) ? firstMaterial(cell) : 0;
		this.last = isBlock(cell) ? lastMaterial(cell) : 0;
	}

	shape = (shape = 0, turn = 0): number => block(this.first, shape, turn, this.last);

	put(x: number, y: number, z: number, cell = this.shape()) {
		if (isInside(this.size, x, y, z)) this.cells.set(indexOf(this.size, x, y, z), cell);
	}

	/** Only where the part has nothing yet. */
	putFree(x: number, y: number, z: number, cell = this.shape()) {
		if (!this.cells.has(indexOf(this.size, x, y, z))) this.put(x, y, z, cell);
	}

	fill({ x0, y0, z0, x1, y1, z1 }: Box, cell = this.shape(), isWanted: (spot: Spot) => boolean = () => true) {
		for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (isWanted({ x, y, z })) this.put(x, y, z, cell);
	}
}

const isRim = ({ x0, y0, x1, y1 }: Box, { x, y }: Spot): boolean => x === x0 || x === x1 || y === y0 || y === y1;

/** All cells of a part, by index. A pit gives holes, and "Earth" gives empty cells. */
export function blocksOf(size: number, recipe: Recipe): Map<number, number> {
	const mold = new Mold(size, recipe.cell);
	MAKERS[recipe.kind](mold, recipe);
	return withMirrored(size, mold.cells, recipe.mirror);
}

const MAKERS: Record<Kind, (mold: Mold, recipe: Recipe) => void> = {
	block(mold, { box, axis, isHollow, cell }) {
		const isInner = (low: number, value: number, high: number) => value > low && value < high;
		mold.fill(box, cell, ({ x, y, z }) => {
			const inner = [isInner(box.x0, x, box.x1), isInner(box.y0, y, box.y1), isInner(box.z0, z, box.z1)];
			return !isHollow || !inner.every((isInside, other) => isInside || other === axis);
		});
	},
	floor: (mold, recipe) => fillPlan(mold, recipe, () => true),
	wall: (mold, recipe) => stepsOf(laneOf(recipe)).forEach(({ x, y }) => mold.fill({ ...recipe.box, x0: x, x1: x, y0: y, y1: y })),
	room: makeRoom,
	ramp: makeRamp,
	hall: makeRamp,
	stand: makeStand,
	roof: (mold, recipe) => (isGable(recipe) ? makeGableRoof(mold, recipe.box) : makeHipRoof(mold, recipe)),
	pillar(mold, { box }) {
		for (const x of postsOf(box.x0, box.x1)) for (const y of postsOf(box.y0, box.y1)) if (isRim(box, { x, y, z: 0 })) mold.fill({ ...box, x0: x, x1: x, y0: y, y1: y });
	},
	fence: makeFence,
	door: (mold, { box, turn }) => mold.fill(box, fitting(DOOR, turn)),
	window: (mold, { box, turn, style }) => mold.fill(box, mold.shape(shapeId(style), turn)),
	ladder: (mold, { box, turn }) => mold.fill(box, fitting(LADDER, turn)),
	pit: (mold, { box }) => mold.fill({ ...box, z1: Math.min(box.z1, GROUND - 1) }, DUG),
	group(mold, { box, cut }) {
		if (!cut) return;
		for (let z = box.z0; z <= box.z1; z++) for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) {
			const [cx, cy, cz] = [(x - box.x0) % cut.width, (y - box.y0) % cut.depth, (z - box.z0) % cut.height];
			const cell = cut.cells[(cz * cut.depth + cy) * cut.width + cx];
			if (isThing(cell)) mold.put(x, y, z, cell);
		}
	},
};

/** The places of the pillars in a row: both ends, and as many between them as it needs. */
export function postsOf(low: number, high: number): number[] {
	const gaps = Math.max(1, Math.ceil((high - low) / PILLAR_GAP));
	return [...new Set(Array.from({ length: gaps + 1 }, (_, at) => Math.round(low + ((high - low) * at) / gaps)))];
}

const isGentle = (style: string) => style === 'gentle';

function fillPlan(mold: Mold, recipe: Recipe, isWanted: (isRim: boolean, z: number) => boolean) {
	const plan = Plan.of(areasOf(recipe));
	for (const cell of plan.cells) {
		const isRim = plan.isRim(cell);
		for (let z = recipe.box.z0; z <= recipe.box.z1; z++) if (isWanted(isRim, z)) mold.put(cell.x, cell.y, z);
	}
}

/** Walls, with a top. A room up in the air gets a floor right under it. On top of another part, that part is the floor. */
function makeRoom(mold: Mold, recipe: Recipe) {
	const { box, style } = recipe;
	fillPlan(mold, recipe, (isRim, z) => isRim || (style === 'closed' && z === box.z1));
	if (box.z0 > GROUND) for (const { x, y } of Plan.of(areasOf(recipe)).cells) mold.put(x, y, box.z0 - 1);
	if (recipe.windows) addWindows(mold, recipe, recipe.windows);
	if (recipe.hasTorches) addTorches(mold, recipe);
}

/** Windows and torches come back in the same beat along each wall, and both halves of a wall are the same. */
const BEAT = 3;
const WINDOW_AT = 2;
const TORCH_AT = 1;

/** The straight pieces of the walls, with how far each cell is from the nearest corner. */
function wallCellsOf(recipe: Recipe): { x: number; y: number; out: number; fromCorner: number }[] {
	const plan = Plan.of(areasOf(recipe));
	const isStraight = (x: number, y: number, out: number) => {
		const sides = plan.has(x, y) ? plan.openSides({ x, y }) : [];
		return sides.length === 1 && sides[0] === out;
	};
	return plan.cells.flatMap(({ x, y }) => {
		const [out] = plan.openSides({ x, y });
		if (out === undefined || !isStraight(x, y, out)) return [];
		const [dx, dy] = WAYS[(out + 1) % 4];
		let fromCorner = 1;
		while (isStraight(x + dx * fromCorner, y + dy * fromCorner, out) && isStraight(x - dx * fromCorner, y - dy * fromCorner, out)) fromCorner++;
		return [{ x, y, out, fromCorner }];
	});
}

/** At the height of the eyes. */
function addWindows(mold: Mold, recipe: Recipe, style: string) {
	const z = recipe.box.z0 + 1;
	if (z >= recipe.box.z1) return;
	for (const { x, y, out, fromCorner } of wallCellsOf(recipe)) if (fromCorner % BEAT === WINDOW_AT) mold.put(x, y, z, mold.shape(shapeId(style), out));
}

function addTorches(mold: Mold, recipe: Recipe) {
	const z = Math.min(recipe.box.z1, recipe.box.z0 + 2);
	for (const { x, y, out, fromCorner } of wallCellsOf(recipe)) if (fromCorner % BEAT === TORCH_AT) mold.put(x + WAYS[out][0], y + WAYS[out][1], z, fitting(TORCH, opposite(out)));
}

/** Each step stands on a block, and each bend is a flat landing. On the ground, a flat piece needs no blocks. */
function makeRamp(mold: Mold, recipe: Recipe) {
	const lane = laneOf(recipe);
	const { width, style } = lane;
	const floor = (x: number, y: number, z: number) => z > GROUND && mold.put(x, y, z - 1);
	for (const step of stepsOf(lane)) {
		const layer = step.by < 0 ? step.z - 1 : step.z;
		// On the way down, the high half comes first.
		const isHighHalf = step.by > 0 ? step.half === 1 : step.half === 0;
		const shape = style === 'stairs' ? STAIRS : !isGentle(style) ? RAMP : isHighHalf ? GENTLE_HIGH : GENTLE_LOW;
		for (const { x, y } of acrossOf(step, width)) {
			floor(x, y, layer);
			if (step.by) mold.put(x, y, layer, mold.shape(shape, step.by > 0 ? step.turn : (step.turn + 2) % 4));
		}
	}
	for (const { z, ...square } of landingsOf(lane)) for (const { x, y } of Plan.of([square]).cells) floor(x, y, z);
	if (recipe.edge && recipe.edge !== 'open') addRampSides(mold, lane, recipe);
}

/** Along the edge of a deck, with a post on each corner. In one line, it is a straight fence. */
function makeFence(mold: Mold, recipe: Recipe) {
	const { box, style, turn } = recipe;
	const [width, depth] = sizeOf(box);
	const shape = shapeId(style);
	const plan = Plan.of(areasOf(recipe));
	if (width === 1 || depth === 1) {
		const isRightWay = width === depth || (width === 1) === Boolean(turn % 2);
		return mold.fill(box, style === 'block' ? undefined : mold.shape(shape, isRightWay ? turn : (turn + 1) % 4));
	}
	for (const cell of plan.cells) {
		if (!plan.isRim(cell)) continue;
		const sides = plan.openSides(cell);
		mold.put(cell.x, cell.y, box.z0, style === 'block' ? undefined : sides.length === 1 ? mold.shape(shape, sides[0]) : mold.shape(POLE));
	}
}
