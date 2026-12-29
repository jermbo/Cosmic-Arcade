// Finds a ramp from here to there: it climbs, goes flat and turns back as often as it must.
import { FITTINGS, SHAPES } from '../../config/blocks.ts';
import { fittingOf, isBlock, isThing, shapeOf } from '../cell.ts';
import { GROUND, indexOf, isInside } from '../grid.ts';
import type { Grid } from '../grid.ts';
import { acrossOf, opposite, runOf, TOP_LEVEL, WAYS, withLevels } from './lane.ts';
import type { Rise, Step } from './lane.ts';

/** The place where a ramp arrives. `turn` is the way that someone walks in. */
export interface Link {
	x: number;
	y: number;
	/** The level of the floor behind it. */
	z: number;
	turn: number;
	isDoor: boolean;
}

interface Shape {
	width: number;
	style: string;
}
interface Start {
	x: number;
	y: number;
	z: number;
	turn: number;
	/** How many flat cells end here. */
	flat: number;
	cost: number;
	/** What is built up to here already. */
	before: Step[];
}
interface Node {
	x: number;
	y: number;
	z: number;
	turn: number;
	flat: number;
	cost: number;
	guess: number;
	from: Node | null;
	start: Start;
	/** The cells that it took to get here. */
	added: { x: number; y: number; by: Rise }[];
}

const BEND_COST = 3;
const CLIMB_COST = 1.15;
/** A drawn cell that the route does not use costs a little, so it stays close to the drawing. */
const DROP_COST = 1.4;
/** Room between two floors of the same way: a block, the feet, the head and a ramp. */
const HEADROOM = 4;
const MAX_NODES = 60_000;
/** More than 1 looks harder toward the goal. A good way now is better than the best way later. */
const HURRY = 1.6;

const isInTheWay = (cell: number) => isThing(cell) && !(isBlock(cell) ? SHAPES[shapeOf(cell)].isOpen : FITTINGS[fittingOf(cell)].group === 'trap');

class Search {
	private readonly heap: Node[] = [];
	private readonly best = new Map<number, number>();
	private readonly grid: Grid;
	private readonly shape: Shape;
	private readonly isGoal: (node: Node) => boolean;
	private readonly guess: (x: number, y: number, z: number) => number;
	private readonly reach: number;

	constructor(grid: Grid, shape: Shape, isGoal: (node: Node) => boolean, guess: (x: number, y: number, z: number) => number) {
		this.grid = grid;
		this.shape = shape;
		this.isGoal = isGoal;
		this.guess = guess;
		this.reach = shape.width >> 1;
	}

	run(starts: Start[]): Node | null {
		for (const start of starts) this.push({ ...start, from: null, start, added: [], guess: 0 });
		for (let count = 0; this.heap.length && count < MAX_NODES; count++) {
			const node = this.pop();
			if (node.cost > (this.best.get(this.keyOf(node)) ?? Infinity)) continue;
			if (this.isGoal(node)) return node;
			this.expand(node);
		}
		return null;
	}

	private expand(node: Node) {
		const { x, y, z, turn } = node;
		const run = runOf(this.shape.style);
		const ahead = (count: number, by: Rise, way = turn) => Array.from({ length: count }, (_, at) => ({ x: x + WAYS[way][0] * (at + 1), y: y + WAYS[way][1] * (at + 1), by }));
		this.go(node, ahead(1, 0), 0, turn, 1);
		if (z < TOP_LEVEL) this.go(node, ahead(run, 1), 1, turn, run * CLIMB_COST);
		if (z > GROUND) this.go(node, ahead(run, -1), -1, turn, run * CLIMB_COST);
		if (node.flat <= this.reach) return;
		for (const way of [(turn + 1) % 4, (turn + 3) % 4]) {
			if (this.reach) this.go(node, ahead(this.reach, 0, way), 0, way, BEND_COST + this.reach);
			// On a narrow way, the bend is the cell itself. The next step goes the new way.
			else for (const by of [0, 1, -1] as const) if (z + by >= GROUND && z + by <= TOP_LEVEL) this.go(node, ahead(by ? run : 1, by, way), by, way, BEND_COST + (by ? run * CLIMB_COST : 1));
		}
	}

	private go(from: Node, added: Node['added'], by: Rise, turn: number, cost: number) {
		const { z } = from;
		if (!added.every((cell) => this.isFree(cell, turn, z, by)) || added.some((cell) => this.meetsItself(from, cell, z))) return;
		const last = added.at(-1)!;
		const isStraight = turn === from.turn;
		this.push({ x: last.x, y: last.y, z: z + by, turn, flat: by ? 0 : Math.min(this.reach + 1, (isStraight ? from.flat : 0) + added.length), cost: from.cost + cost, guess: 0, from, start: from.start, added });
	}

	private isFree({ x, y }: { x: number; y: number }, turn: number, z: number, by: Rise): boolean {
		const { size, cells } = this.grid;
		const [low, high] = by > 0 ? [z, z + 2] : by < 0 ? [z - 1, z + 1] : [z, z + 1];
		return acrossOf({ x, y, turn }, this.shape.width).every((cell) => {
			if (!isInside(size, cell.x, cell.y)) return false;
			for (let level = low; level <= high; level++) if (isInTheWay(cells[indexOf(size, cell.x, cell.y, level)])) return false;
			const under = cells[indexOf(size, cell.x, cell.y, low - 1)];
			return low === GROUND || !isThing(under) || isBlock(under);
		});
	}

	private meetsItself(from: Node, { x, y }: { x: number; y: number }, z: number): boolean {
		const { width } = this.shape;
		let near = width * 2;
		const meets = (other: { x: number; y: number }, level: number) => Math.abs(other.x - x) < width && Math.abs(other.y - y) < width && Math.abs(level - z) < HEADROOM;
		for (let node: Node | null = from; node; node = node.from) {
			for (let at = node.added.length - 1; at >= 0; at--) if (--near < 0 || width === 1) if (meets(node.added[at], node.z)) return true;
		}
		const { before } = from.start;
		for (let at = before.length - 1; at >= 0; at--) if (--near < 0 || width === 1) if (meets(before[at], before[at].z)) return true;
		return false;
	}

	private keyOf = ({ x, y, z, turn, flat }: Node) => (indexOf(this.grid.size, x, y, z) * 4 + turn) * 4 + Math.min(3, flat);

	private push(node: Node) {
		const key = this.keyOf(node);
		if (node.cost >= (this.best.get(key) ?? Infinity)) return;
		this.best.set(key, node.cost);
		node.guess = node.cost + HURRY * this.guess(node.x, node.y, node.z);
		const { heap } = this;
		let at = heap.push(node) - 1;
		while (at && heap[(at - 1) >> 1].guess > node.guess) {
			heap[at] = heap[(at - 1) >> 1];
			at = (at - 1) >> 1;
		}
		heap[at] = node;
	}

	private pop(): Node {
		const { heap } = this;
		const top = heap[0];
		const last = heap.pop()!;
		if (!heap.length) return top;
		let at = 0;
		for (;;) {
			let child = at * 2 + 1;
			if (child >= heap.length) break;
			if (child + 1 < heap.length && heap[child + 1].guess < heap[child].guess) child++;
			if (heap[child].guess >= last.guess) break;
			heap[at] = heap[child];
			at = child;
		}
		heap[at] = last;
		return top;
	}
}

function cellsOf(end: Node): Node['added'] {
	const parts: Node['added'][] = [];
	for (let node: Node | null = end; node; node = node.from) parts.push(node.added);
	return parts.reverse().flat();
}

/** Each step goes the way from the cell before it. */
function toSteps(cells: { x: number; y: number; by: Rise }[], level: number, style: string, turn: number): Step[] {
	const steps = cells.map((cell, at): Step => {
		const [from, to] = at ? [cells[at - 1], cell] : [cell, cells[1] ?? cell];
		const way = to.x === from.x && to.y === from.y ? turn : to.x !== from.x ? (to.x > from.x ? 1 : 3) : to.y > from.y ? 2 : 0;
		return { ...cell, turn: way, z: 0, half: 0 };
	});
	return withLevels(steps, level, style);
}

/** From a door or an edge down to the ground, and then turned around: a ramp that starts on the ground. */
export function wayUpTo(grid: Grid, links: (Link & { extra?: number })[], shape: Shape): { steps: Step[]; link: Link } | null {
	const run = runOf(shape.style);
	const search = new Search(grid, shape, (node) => node.z === GROUND && node.from !== null, (_, __, z) => (z - GROUND) * run);
	const starts = links.filter(({ z }) => z > GROUND).flatMap((link): Start[] => {
		const [dx, dy] = WAYS[link.turn];
		const start: Start = { x: link.x + dx, y: link.y + dy, z: link.z, turn: opposite(link.turn), flat: 0, cost: link.extra ?? 0, before: [] };
		// In front of a door, the first cell is flat.
		return link.isDoor ? landingAt(grid, start) : [start];
	});
	const end = search.run(starts);
	if (!end) return null;
	const down = [...end.start.before, ...cellsOf(end)];
	const up = down.reverse().map(({ x, y, by }) => ({ x, y, by: -by as Rise }));
	const last = up.at(-1)!;
	const link = links.find((one) => one.x === last.x && one.y === last.y && one.z === end.start.z)!;
	return { steps: toSteps(up, GROUND, shape.style, link.turn), link };
}

function landingAt(grid: Grid, start: Start): Start[] {
	const [dx, dy] = WAYS[start.turn];
	const [x, y] = [start.x + dx, start.y + dy];
	if (!isInside(grid.size, x, y) || [0, 1].some((up) => isInTheWay(grid.cells[indexOf(grid.size, x, y, start.z + up)]))) return [];
	return [{ ...start, x, y, flat: 1, before: [{ x, y, z: start.z, by: 0, turn: start.turn, half: 0 }] }];
}

/** A route can leave a drawn line at each of its cells. */
function startsOn(drawn: Step[], run: number, width: number): Start[] {
	let flat = 0;
	return drawn.flatMap((step, at): Start[] => {
		flat = step.by ? 0 : at && drawn[at - 1].turn !== step.turn ? 1 : flat + 1;
		if (step.by && step.half !== run - 1) return [];
		const cost = (drawn.length - 1 - at) * DROP_COST;
		const start = { x: step.x, y: step.y, z: step.z + step.by, turn: step.turn, flat: Math.min(flat, (width >> 1) + 1), cost, before: drawn.slice(0, at + 1) };
		// A single cell can go any way.
		return drawn.length === 1 ? [0, 1, 2, 3].map((turn) => ({ ...start, turn })) : [start];
	});
}

/** Goes on from a drawn line to the nearest of these places. With `keepsAll`, it leaves out a part of the drawing only when there is no other way. */
export function wayOnTo(grid: Grid, drawn: Step[], links: (Link & { extra?: number })[], shape: Shape, keepsAll: boolean): { steps: Step[]; link: Link } | null {
	const run = runOf(shape.style);
	const goals = new Map(links.map((link) => [`${link.x} ${link.y} ${link.z}`, link]));
	const box = { x0: Math.min(...links.map(({ x }) => x)), x1: Math.max(...links.map(({ x }) => x)), y0: Math.min(...links.map(({ y }) => y)), y1: Math.max(...links.map(({ y }) => y)) };
	const levels = links.map(({ z }) => z);
	const [low, high] = [Math.min(...levels), Math.max(...levels)];
	const guess = (x: number, y: number, z: number) => Math.max(Math.max(box.x0 - x, 0, x - box.x1) + Math.max(box.y0 - y, 0, y - box.y1), Math.max(low - z, 0, z - high) * run * CLIMB_COST);
	const isGoal = (node: Node) => {
		const link = goals.get(`${node.x} ${node.y} ${node.z}`);
		return link !== undefined && link.turn === node.turn && (!link.isDoor || node.flat > 0);
	};
	const all = startsOn(drawn, run, shape.width);
	const fromEnd = all.filter(({ before }) => before.length === drawn.length);
	// When the drawing itself is in the way, only the place where it starts counts.
	const tries = [...(keepsAll ? [fromEnd] : []), all, startsOn([{ ...drawn[0], by: 0, half: 0 }], run, shape.width)];
	let end: Node | null = null;
	for (const starts of tries) if ((end ??= new Search(grid, shape, isGoal, guess).run(starts))) break;
	if (!end) return null;
	const cells = [...end.start.before, ...cellsOf(end)];
	return { steps: toSteps(cells, drawn[0].z, shape.style, drawn[0].turn), link: goals.get(`${end.x} ${end.y} ${end.z}`)! };
}
