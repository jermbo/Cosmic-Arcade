// A hallway from one room to another. It picks the walls, goes up or down stairs, and turns where it must.
import { isThing } from '../cell.ts';
import { indexOf, isInside } from '../grid.ts';
import type { Grid } from '../grid.ts';
import { Plan } from './area.ts';
import type { Cell } from './area.ts';
import { acrossOf, bendsOf, opposite, turnsOf, WAYS } from './lane.ts';
import { givesWay } from './legs.ts';
import { areasOf, fitBox, laneOf } from './recipe.ts';
import type { Kind, Recipe } from './recipe.ts';
import { wayOnTo } from './route.ts';
import type { Link } from './route.ts';

const STYLE = 'stairs';
const BEND_COST = 4;
/** How many walls to try before the best one is good enough. */
const ENOUGH = 2;

/** What a hallway can go to. */
export const isPlace = (kind: Kind): boolean => kind === 'room' || kind === 'floor' || kind === 'stand';

const levelOf = ({ kind, box }: Recipe): number => (kind === 'floor' ? box.z1 + 1 : box.z0);

/** Where a hallway leaves a wall so that it goes straight to the other room, when the two are next to each other. */
function wantedAlong(own: [number, number], other: [number, number]): number {
	const [low, high] = [Math.max(own[0], other[0]), Math.min(own[1], other[1])];
	if (low <= high) return (low + high) / 2;
	return other[0] > own[1] ? own[1] : own[0];
}

/** One place in each wall, the wall that looks at the other room first. */
function doorwaysTo(grid: Grid, room: Recipe, other: Recipe, width: number): Link[] {
	const plan = Plan.of(areasOf(room));
	const [a, b] = [room.box, other.box];
	const wanted = { x: wantedAlong([a.x0, a.x1], [b.x0, b.x1]), y: wantedAlong([a.y0, a.y1], [b.y0, b.y1]) };
	const middle = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
	const z = levelOf(room);
	const isWall = ({ x, y }: Cell, out: number) => plan.has(x, y) && plan.openSides({ x, y }).join() === String(out);
	const isFree = ({ x, y }: Cell) => isInside(grid.size, x, y) && [z, z + 1].every((level) => {
		const cell = grid.cells[indexOf(grid.size, x, y, level)];
		return !isThing(cell) || givesWay(cell);
	});
	return WAYS.flatMap(([dx, dy], out): Link[] => {
		const along = out % 2 ? 'y' : 'x';
		const places = plan.cells
			.filter((cell) => acrossOf({ ...cell, turn: out }, width).every((one) => isWall(one, out) && isFree({ x: one.x + dx, y: one.y + dy })))
			.sort((one, two) => Math.abs(one[along] - wanted[along]) - Math.abs(two[along] - wanted[along]));
		return places.length ? [{ x: places[0].x + dx, y: places[0].y + dy, z, turn: opposite(out), isDoor: true }] : [];
	}).sort((one, two) => Math.hypot(one.x - middle.x, one.y - middle.y) - Math.hypot(two.x - middle.x, two.y - middle.y));
}

/** The best hallway from `start` to `end`. `like` gives its width, its sides and its material. Null when there is no way. */
export function hallBetween(grid: Grid, start: Recipe, end: Recipe, like: Recipe): Recipe | null {
	const { width = 1 } = like;
	const goals = doorwaysTo(grid, end, start, width);
	if (!goals.length) return null;
	const found: { recipe: Recipe; cost: number }[] = [];
	for (const from of doorwaysTo(grid, start, end, width)) {
		const way = wayOnTo(grid, [{ x: from.x, y: from.y, z: from.z, by: 0, turn: opposite(from.turn), half: 0 }], goals, { width, style: STYLE }, true);
		if (!way) continue;
		const recipe = fitBox({ ...like, kind: 'hall', style: STYLE, points: bendsOf(way.steps, STYLE), sketch: undefined, turn: way.steps[0].turn, link: way.link, from });
		const bends = turnsOf(laneOf(recipe)).filter((turn, at, all) => at && turn !== all[at - 1]).length;
		found.push({ recipe, cost: way.steps.length + bends * BEND_COST });
		if (found.length === ENOUGH) break;
	}
	return found.sort((one, two) => one.cost - two.cost)[0]?.recipe ?? null;
}
