// A path for zombies, drawn from point to point. It makes the floor, the ramps and the sides,
// and opens every wall that it goes through.
import { FITTINGS, POLE, RAMP } from '../config/blocks.ts';
import { block, fittingOf, isBlock, isFitting, isThing, shapeOf } from './cell.ts';
import { airAt, copyGrid, indexOf, isEarth, isInside, LAYERS } from './grid.ts';
import type { Grid, Spot } from './grid.ts';

/** What is next to the path: nothing, bars to shoot through, or a wall. */
export type PathEdge = 'open' | 'bars' | 'walls';
export const PATH_EDGES: { value: PathEdge; label: string }[] = [
	{ value: 'open', label: 'Open' },
	{ value: 'bars', label: 'Bars' },
	{ value: 'walls', label: 'Walls' },
];

export interface PathStyle {
	material: number;
	later: number;
	width: number;
	edge: PathEdge;
}

export type PathProblem = { kind: 'too-steep'; missing: number } | { kind: 'crosses' } | { kind: 'too-high' };

export interface PathPlan {
	/** What each cell becomes. */
	cells: Map<number, number>;
	/** The cells that zombies walk through. Nothing may stand here. */
	free: Set<number>;
	/** The middle of the path, step by step. */
	way: number[];
}

type Direction = readonly [number, number];
interface LaneCell extends Spot {
	/** The side that a ramp goes up to. Null for a flat place. */
	turn: number | null;
	directions: Direction[];
}

export const MAX_PATH_WIDTH = 3;
/** How far a lane goes to each side of its middle, by its width. */
const REACHES = [[0], [0, 1], [-1, 0, 1]];
const NEIGHBORS: Direction[] = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const turnTo = ([dx, dy]: Direction): number => (dx ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);

/** The `z` of a point is the layer of the feet. */
export function planPath(grid: Grid, points: Spot[], style: PathStyle): PathPlan | PathProblem {
	const lane = layLane(points, REACHES[style.width - 1].length > 1 ? 1 : 0);
	return 'kind' in lane ? lane : new PathBuilder(grid, style, lane).build();
}

export const isProblem = (plan: PathPlan | PathProblem): plan is PathProblem => 'kind' in plan;

export function putPath(grid: Grid, plan: PathPlan): Grid {
	const next = copyGrid(grid);
	for (const [index, cell] of plan.cells) next.cells[index] = cell;
	return next;
}

/** The middle line of the path, one cell after the other. */
function layLane(points: Spot[], room: number): LaneCell[] | PathProblem {
	const [first, ...rest] = points;
	const lane: LaneCell[] = [{ ...first, turn: null, directions: [] }];
	let heading: Direction | null = null;
	for (const point of rest) {
		const leg = layLeg(lane.at(-1)!, point, heading, room);
		if ('kind' in leg) return leg;
		if (!leg.length) continue;
		lane.at(-1)!.directions.push(leg[0].directions[0]);
		lane.push(...leg);
		heading = leg.at(-1)!.directions[0];
	}
	return lane;
}

/** One straight piece, or two with a corner. The ramps come as early as they can. */
function layLeg(from: Spot, to: Spot, heading: Direction | null, room: number): LaneCell[] | PathProblem {
	const across: Direction = [Math.sign(to.x - from.x), 0];
	const along: Direction = [0, Math.sign(to.y - from.y)];
	const [wide, deep] = [Math.abs(to.x - from.x), Math.abs(to.y - from.y)];
	const goesAcrossFirst = heading ? heading[0] !== 0 : wide >= deep;
	const runs: [Direction, number][] = goesAcrossFirst ? [[across, wide], [along, deep]] : [[along, deep], [across, wide]];
	const straights = runs.filter(([, length]) => length > 0);

	const climb = to.z - from.z;
	const step = Math.sign(climb);
	let left = Math.abs(climb);
	let { x, y, z } = from;
	const cells: LaneCell[] = [];
	straights.forEach(([direction, length], piece) => {
		for (let at = 1; at <= length; at++) {
			x += direction[0];
			y += direction[1];
			// The flat square of a corner needs room on both sides.
			const isFlat = at <= room || at >= length - room || !left;
			if (isFlat) cells.push({ x, y, z, turn: null, directions: [direction] });
			else {
				cells.push({ x, y, z: step > 0 ? z : z - 1, turn: turnTo(step > 0 ? direction : [-direction[0], -direction[1]]), directions: [direction] });
				z += step;
				left--;
			}
		}
		if (piece + 1 < straights.length) cells.at(-1)!.directions.push(straights[piece + 1][0]);
	});
	return left ? { kind: 'too-steep', missing: left } : cells;
}

class PathBuilder {
	private readonly grid: Grid;
	private readonly style: PathStyle;
	private readonly middle: LaneCell[];
	private readonly lane: LaneCell[];
	private readonly cells = new Map<number, number>();
	private readonly free = new Set<number>();

	constructor(grid: Grid, style: PathStyle, middle: LaneCell[]) {
		this.grid = grid;
		this.style = style;
		this.middle = middle;
		this.lane = middle.flatMap((cell) => this.widen(cell));
	}

	build(): PathPlan | PathProblem {
		if (this.lane.some((cell) => cell.z + 3 >= LAYERS || cell.z < 1)) return { kind: 'too-high' };
		const floors: number[] = [];
		for (const cell of this.lane) {
			const { x, y, z, turn } = cell;
			this.addFloor(x, y, z - 1, floors);
			if (turn === null) this.free.add(this.at(x, y, z));
			else {
				this.cells.set(this.at(x, y, z), block(this.style.material, RAMP, turn, this.style.later));
				floors.push(this.at(x, y, z));
				this.free.add(this.at(x, y, z + 2));
			}
			this.free.add(this.at(x, y, z + 1));
		}
		// A zombie on one part would hit its head on the floor of another part.
		if (floors.some((index) => this.free.has(index))) return { kind: 'crosses' };
		if (this.style.edge !== 'open') this.addSides();
		for (const index of this.free) if (this.isInTheWay(index)) this.cells.set(index, airAt(this.grid.size, index));
		return { cells: this.cells, free: this.free, way: this.middle.map(({ x, y, z }) => this.at(x, y, z)) };
	}

	private at = (x: number, y: number, z: number): number => indexOf(this.grid.size, x, y, z);

	/** A straight cell gets wider to its sides. A corner becomes a square. */
	private widen(cell: LaneCell): LaneCell[] {
		const reach = REACHES[this.style.width - 1];
		const goesAcross = cell.directions.some(([dx]) => dx !== 0);
		const goesAlong = cell.directions.some(([, dy]) => dy !== 0);
		const isSquare = goesAcross === goesAlong;
		const wide: LaneCell[] = [];
		for (const dx of isSquare || goesAlong ? reach : [0]) {
			for (const dy of isSquare || goesAcross ? reach : [0]) {
				if (isInside(this.grid.size, cell.x + dx, cell.y + dy)) wide.push({ ...cell, x: cell.x + dx, y: cell.y + dy });
			}
		}
		return wide;
	}

	private addFloor(x: number, y: number, z: number, floors: number[]) {
		const index = this.at(x, y, z);
		floors.push(index);
		const there = this.grid.cells[index];
		const isFloor = isEarth(this.grid, index) || (isBlock(there) && shapeOf(there) === 0) || this.cells.has(index);
		if (!isFloor) this.cells.set(index, block(this.style.material, 0, 0, this.style.later));
	}

	/** Bars or walls next to the lane, on a floor of their own. Both ends stay open. */
	private addSides() {
		const { material, later, edge } = this.style;
		const side = block(material, edge === 'bars' ? POLE : 0, 0, later);
		for (const cell of this.lane) {
			for (const [dx, dy] of NEIGHBORS) {
				const [x, y] = [cell.x + dx, cell.y + dy];
				if (!isInside(this.grid.size, x, y) || this.isPastAnEnd(x, y)) continue;
				const height = cell.turn === null ? 2 : 3;
				for (let z = cell.z - 1; z < cell.z + height; z++) {
					const index = this.at(x, y, z);
					if (this.free.has(index) || this.cells.has(index) || isThing(this.grid.cells[index]) || isEarth(this.grid, index)) continue;
					this.cells.set(index, z < cell.z ? block(material, 0, 0, later) : side);
				}
			}
		}
	}

	private isPastAnEnd(x: number, y: number): boolean {
		const [first, last] = [this.middle[0], this.middle.at(-1)!];
		if (first === last) return true;
		const [out] = first.directions;
		return this.isPast(x, y, first, [-out[0], -out[1]]) || this.isPast(x, y, last, last.directions[0]);
	}

	private isPast(x: number, y: number, end: LaneCell, [dx, dy]: Direction): boolean {
		const reach = REACHES[this.style.width - 1];
		const [forward, aside] = dx ? [(x - end.x) * dx, y - end.y] : [(y - end.y) * dy, x - end.x];
		return forward === 1 && aside >= reach[0] - 1 && aside <= reach.at(-1)! + 1;
	}

	/** Spikes and ladders on the path stay. Zombies walk through them. */
	private isInTheWay(index: number): boolean {
		const cell = this.grid.cells[index];
		return isEarth(this.grid, index) || isBlock(cell) || (isFitting(cell) && FITTINGS[fittingOf(cell)].path === 'closed');
	}
}

/** The cells of a route that pillars must not fill: the feet and the head. */
export function cellsOfWay(size: number, feet: Iterable<number>): Set<number> {
	const cells = new Set<number>();
	for (const index of feet) for (const above of [0, 1, 2]) if (index + above * size * size < size * size * LAYERS) cells.add(index + above * size * size);
	return cells;
}
