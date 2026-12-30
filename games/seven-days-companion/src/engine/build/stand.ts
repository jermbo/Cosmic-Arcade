// A place to fight from: a floor for the player, with something between them and the zombies that a club goes through.
// It is next to a ramp, so the zombies walk past it, or on the outside of a building.
import { POLE } from '../../config/blocks.ts';
import { GROUND, isInside, LAYERS, spotOf } from '../grid.ts';
import type { Box, Grid, Spot } from '../grid.ts';
import type { Mold } from './blocks.ts';
import { thingsIn } from './box.ts';
import { goalsAt } from './connect.ts';
import { recipeOf } from './hand.ts';
import type { Hand, Target } from './hand.ts';
import { acrossOf, opposite, stepsOf, turnOfWay, WAYS } from './lane.ts';
import type { Lane, Step } from './lane.ts';
import { givesWay } from './legs.ts';
import { laneOf, shapeId, STAND_HEIGHT } from './recipe.ts';
import type { Recipe } from './recipe.ts';
import type { Link } from './route.ts';
import type { World } from './world.ts';

const WIDTH = 3;
const DEPTH = 3;
const RAILING = shapeId('railing');

/** The sides (0 to 3) of the box that this cell is at. */
const sidesAt = ({ x0, y0, x1, y1 }: Box, x: number, y: number): number[] => [y === y0, x === x1, y === y1, x === x0].flatMap((isAt, side) => (isAt ? [side] : []));

/** The row that the zombies come along. It takes the place of the side of the ramp. */
export const isInFront = ({ box, turn, foe }: Recipe, { x, y }: Pick<Spot, 'x' | 'y'>): boolean => foe === 'beside' && sidesAt(box, x, y).includes(turn);

/** The place where someone goes in from the ramp. */
export function entranceOf(recipe: Recipe): Spot[] {
	const { kind, box, turn, foe, enter } = recipe;
	if (kind !== 'stand' || foe !== 'beside' || enter === undefined) return [];
	const cell = { x: turn === 1 || enter === 1 ? box.x1 : box.x0, y: turn === 2 || enter === 2 ? box.y1 : box.y0 };
	return Array.from({ length: STAND_HEIGHT }, (_, up) => ({ ...cell, z: box.z0 + up }));
}

export function makeStand(mold: Mold, recipe: Recipe) {
	const { box, turn, style, foe } = recipe;
	const [entrance] = entranceOf(recipe);
	const shape = style === 'block' ? 0 : shapeId(style);
	for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) {
		if (box.z0 > GROUND) mold.put(x, y, box.z0 - 1);
		if (entrance?.x === x && entrance.y === y) continue;
		const sides = sidesAt(box, x, y);
		const toFoe = sides.filter((side) => (side === turn) === (foe === 'beside'));
		if (toFoe.length) {
			// A low wall is open at the height of the head. A corner of bars is a pole, because bars stand on one side only.
			const cell = style === 'block' || toFoe.length === 1 ? mold.shape(shape, toFoe[0]) : mold.shape(POLE);
			mold.put(x, y, box.z0, cell);
			if (style !== 'block') mold.put(x, y, box.z0 + 1, cell);
		} else if (foe === 'beside' && sides.length) mold.put(x, y, box.z0, sides.length === 1 ? mold.shape(RAILING, sides[0]) : mold.shape(POLE));
	}
}

/** Where the player stands. */
export const middleOf = ({ x0, y0, x1, y1, z0 }: Box): Spot => ({ x: (x0 + x1) >> 1, y: (y0 + y1) >> 1, z: z0 });

/** The box of a place that is fixed here. `link` is its first cell, and looks at what holds it. */
function boxAt({ x, y, z, turn }: Link, width = WIDTH, depth = DEPTH): Box {
	const [dx, dy] = WAYS[opposite(turn)];
	const rows = [{ x, y, turn }, { x: x + dx * (depth - 1), y: y + dy * (depth - 1), turn }].flatMap((row) => acrossOf(row, width));
	const [columns, lines] = [rows.map((cell) => cell.x), rows.map((cell) => cell.y)];
	return { x0: Math.min(...columns), y0: Math.min(...lines), z0: z, x1: Math.max(...columns), y1: Math.max(...lines), z1: z + STAND_HEIGHT - 1 };
}

const fits = (size: number, { x0, y0, x1, y1, z1 }: Box): boolean => isInside(size, x0, y0) && isInside(size, x1, y1) && z1 < LAYERS;

/** The first cell next to a ramp. `aside` is 1 for the right of someone who walks up, and 3 for the left. */
function linkBeside(lane: Lane, step: Step, aside: number): Link {
	const out = (step.turn + aside) % 4;
	const [dx, dy] = WAYS[out];
	const edge = acrossOf(step, lane.width).reduce((far, cell) => ((cell.x - far.x) * dx + (cell.y - far.y) * dy > 0 ? cell : far));
	return { x: edge.x + dx, y: edge.y + dy, z: Math.max(step.z, step.z + step.by), turn: opposite(out), isDoor: false };
}

const asideOf = (step: Step, link: Link): number => (opposite(link.turn) - step.turn + 4) % 4;

/** The step that a fighting spot is next to. */
function stepOf(lane: Lane, link: Pick<Link, 'x' | 'y' | 'z'>): number {
	const away = stepsOf(lane).map(({ x, y, z }) => Math.abs(x - link.x) + Math.abs(y - link.y) + Math.abs(z - link.z));
	return away.indexOf(Math.min(...away));
}

const standOn = (hand: Hand, link: Link, foe: Recipe['foe'], enter?: number): Recipe => recipeOf(hand, 'stand', boxAt(link), { link, turn: link.turn, foe, enter, hasLegs: true });

/** Next to this step of a ramp, on the side that the player asks for, or else on the side with room. */
function besideRamp(size: number, hand: Hand, ramp: Recipe, step: Step, wanted: number | null): Recipe | null {
	const sides = wanted === 1 || wanted === 3 ? [wanted, 4 - wanted] : [1, 3];
	const made = sides.map((aside) => standOn(hand, linkBeside(laneOf(ramp), step, aside), 'beside', step.turn));
	return made.find(({ box }) => fits(size, box)) ?? null;
}

/** The best place next to a ramp: the middle of its longest flat piece, or else of the ramp. */
export function standBy(size: number, hand: Hand, ramp: Recipe): Recipe | null {
	const steps = stepsOf(laneOf(ramp));
	let best = { start: Math.max(0, (steps.length >> 1) - 1), length: 1 };
	for (let start = 0; start < steps.length; start++) {
		let end = start;
		while (steps[end + 1]?.by === 0 && steps[end + 1].turn === steps[start].turn && steps[start].by === 0) end++;
		if (steps[start].by === 0 && steps[start].z > GROUND && end - start + 1 > best.length) best = { start, length: end - start + 1 };
	}
	return besideRamp(size, hand, ramp, steps[best.start + (best.length >> 1)] ?? steps[0], null);
}

/** On the outside of a wall, with a door to the room behind it. */
export function standOnWall(size: number, hand: Hand, link: Link): Recipe | null {
	const made = standOn(hand, link, 'around');
	return fits(size, made.box) ? made : null;
}

/** On the first side of a room with nothing in the way. The front is last, because the door is there. */
export function standBeside(grid: Grid, hand: Hand, { box }: Recipe): Recipe | null {
	const [x, y] = [(box.x0 + box.x1) >> 1, (box.y0 + box.y1) >> 1];
	const walls = [{ x: box.x1, y }, { x: box.x0, y }, { x, y: box.y0 }, { x, y: box.y1 }];
	const isFree = (made: Recipe) => thingsIn(grid, made.box).every((index) => givesWay(grid.cells[index]));
	for (const [at, out] of [1, 3, 0, 2].entries()) {
		const [dx, dy] = WAYS[out];
		const made = standOnWall(grid.size, hand, { x: walls[at].x + dx, y: walls[at].y + dy, z: box.z0, turn: opposite(out), isDoor: true });
		if (made && isFree(made)) return made;
	}
	return null;
}

/** What a click makes here. Null when it is not on a ramp or on the side of a building. */
export function standAt({ grid, owner, built }: World, hand: Hand, { index, side }: Target): { recipe: Recipe; host: number | null } | null {
	const { size } = grid;
	const id = owner[index];
	const part = built.get(id);
	const spot = spotOf(size, index);
	const out = side[2] === 0 ? turnOfWay(side[0], side[1]) : null;
	if (part?.recipe.kind === 'ramp') {
		const lane = laneOf(part.recipe);
		const step = stepsOf(lane)[stepOf(lane, spot)];
		const recipe = besideRamp(size, hand, part.recipe, step, out === null ? null : (out - step.turn + 4) % 4);
		return recipe && { recipe, host: id };
	}
	if (out === null) return null;
	const isRoom = part?.recipe.kind === 'room';
	const link = isRoom ? { x: spot.x + side[0], y: spot.y + side[1], z: part.recipe.box.z0, turn: opposite(out), isDoor: true } : goalsAt(grid, index, side)[0];
	const recipe = link && standOnWall(size, hand, { x: link.x, y: link.y, z: link.z, turn: link.turn, isDoor: link.isDoor });
	return recipe ? { recipe, host: part ? (part.host ?? id) : null } : null;
}

/** The same place next to a ramp that has changed. */
export function followRamp(size: number, recipe: Recipe, before: Recipe, after: Recipe): Recipe {
	if (!recipe.link) return recipe;
	const [old, next] = [laneOf(before), laneOf(after)];
	const at = stepOf(old, recipe.link);
	const steps = stepsOf(next);
	const step = steps[Math.min(at, steps.length - 1)];
	const link = linkBeside(next, step, asideOf(stepsOf(old)[at], recipe.link));
	const { x0, x1, y0, y1 } = recipe.box;
	const [across, deep] = recipe.turn % 2 ? [y1 - y0 + 1, x1 - x0 + 1] : [x1 - x0 + 1, y1 - y0 + 1];
	const box = boxAt(link, across, deep);
	return fits(size, box) ? { ...recipe, link, turn: link.turn, enter: step.turn, box } : recipe;
}
