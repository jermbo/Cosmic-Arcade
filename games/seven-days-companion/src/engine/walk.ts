// How a zombie can move on the grid, and the cheapest way from one place to another.
// A place is the cell of the zombie's feet. Its head is in the cell above.
// Every number here is an estimate. See docs/initiatives/seven-days-companion/v1/pathing.md.
import { FITTINGS, SHAPES } from '../config/blocks.ts';
import type { GameData } from '../config/blocks.ts';
import { fittingOf, isBlock, isFitting, materialOf, shapeOf } from './cell.ts';
import type { Stage } from './cell.ts';
import { isEarth } from './grid.ts';
import type { Grid } from './grid.ts';
import { MinHeap } from './min-heap.ts';

const BODY = { open: 0, low: 1, climb: 2, closed: 3, earth: 4 } as const;

const STEP_COST = 1;
const DIAGONAL_COST = 1.4;
const UP_COST = 1.2;
const CLIMB_COST = 1.5;
const FALL_COST_PER_BLOCK = 0.2;
const JUMP_EXTRA_COST = 2;

type MoveKind = 'walk' | 'up' | 'fall' | 'climb' | 'climb-down' | 'jump' | 'break-floor';
const MOVE_KINDS: MoveKind[] = ['walk', 'up', 'fall', 'climb', 'climb-down', 'jump', 'break-floor'];

export interface Move {
	from: number;
	to: number;
	kind: MoveKind;
	/** The blocks a zombie must break to make this move. */
	breaks: number[];
	/** How many blocks it falls. */
	drop: number;
}

export interface Search {
	costs: Float32Array;
	cameFrom: Int32Array;
	moveKinds: Uint8Array;
}

export interface SearchOptions {
	/** Added to the cost of each place, to push a search away from it. */
	extraCost?: Float32Array;
	/** Uses only moves that break nothing. */
	isOpenOnly?: boolean;
	/** What it already cost to get to a start. */
	startCosts?: ReadonlyMap<number, number>;
	/** For a way that breaks blocks: what each place costs without breaking, and what was broken on the way to it. */
	skip?: { openCosts: Float32Array; broken: Float32Array };
}

/** "To", its cost, how it moves, and how much of the cost is for breaking. */
type Visit = (to: number, cost: number, kind: MoveKind, breaking: number) => void;

/** The base as a zombie sees it. */
export class WalkMap {
	readonly grid: Grid;
	readonly layer: number;
	private readonly bodies: Uint8Array;
	private readonly breakCosts: Float32Array;
	private readonly jumpGap: number;

	constructor(grid: Grid, stage: Stage, data: GameData) {
		this.grid = grid;
		this.layer = grid.size * grid.size;
		this.jumpGap = data.jumpGap;
		this.bodies = new Uint8Array(grid.cells.length);
		this.breakCosts = new Float32Array(grid.cells.length);
		grid.cells.forEach((cell, index) => {
			if (isEarth(grid, index)) this.setBody(index, BODY.earth, Infinity);
			else if (isBlock(cell)) this.setBody(index, SHAPES[shapeOf(cell)].walk === 'low' ? BODY.low : BODY.closed, data.materials[materialOf(cell, stage)].breakCost);
			else if (isFitting(cell)) this.setBody(index, BODY[FITTINGS[fittingOf(cell)].path], data.fittingBreakCost);
		});
	}

	private setBody(index: number, body: number, breakCost: number) {
		this.bodies[index] = body;
		this.breakCosts[index] = breakCost;
	}

	/** What it costs to put the feet here. A ramp or a half block is no wall for feet. */
	private feetCost(index: number): number {
		return this.bodies[index] >= BODY.closed ? this.breakCosts[index] : 0;
	}

	private headCost(index: number): number {
		if (index >= this.bodies.length) return 0;
		const body = this.bodies[index];
		return body === BODY.open || body === BODY.climb ? 0 : this.breakCosts[index];
	}

	private isClear(feet: number): boolean {
		return this.feetCost(feet) === 0 && this.headCost(feet + this.layer) === 0;
	}

	/** True when something holds a zombie with its feet in this cell. */
	private isHeld(feet: number): boolean {
		const body = this.bodies[feet];
		if (body === BODY.low || body === BODY.climb || feet < this.layer) return true;
		const below = this.bodies[feet - this.layer];
		return below === BODY.closed || below === BODY.earth || below === BODY.climb;
	}

	canStand(feet: number): boolean {
		return this.isClear(feet) && this.isHeld(feet);
	}

	/** Where something lands that goes into this cell and falls. Null when the cell is not free. */
	landing(feet: number): number | null {
		if (!this.isClear(feet)) return null;
		let at = feet;
		while (!this.isHeld(at)) {
			at -= this.layer;
			if (this.feetCost(at) !== 0) return null;
		}
		return at;
	}

	/** The place to stand nearest to a cell: down from it, or up out of a block. */
	standNear(index: number): number | null {
		const down = this.landing(index);
		if (down !== null) return down;
		for (let at = index + this.layer; at < this.bodies.length; at += this.layer) if (this.canStand(at)) return at;
		return null;
	}

	/** The place to stand on the ground, or on what is built there, in a column. */
	groundOf(column: number, groundLayer: number): number | null {
		return this.standNear(groundLayer * this.layer + column);
	}

	/** Calls `visit` for each move from a place. */
	private forEachMove(feet: number, visit: Visit) {
		const { size } = this.grid;
		const x = feet % size;
		const y = Math.floor(feet / size) % size;
		const roomAbove = this.headCost(feet + 2 * this.layer);

		for (const [dx, dy] of SIDES) {
			if (!isOnPlot(size, x + dx, y + dy)) continue;
			const side = feet + dy * size + dx;
			this.visitSide(feet, side, roomAbove, visit);
			if (roomAbove === 0) this.visitJump(feet, x, y, dx, dy, visit);
		}
		for (const [dx, dy] of CORNERS) {
			if (!isOnPlot(size, x + dx, y + dy)) continue;
			const corner = feet + dy * size + dx;
			if (this.canStand(corner) && this.isClear(feet + dx) && this.isClear(feet + dy * size)) visit(corner, DIAGONAL_COST, 'walk', 0);
		}
		this.visitUpAndDown(feet, visit);
	}

	private visitSide(feet: number, side: number, roomAbove: number, visit: Visit) {
		const breakCost = this.feetCost(side) + this.headCost(side + this.layer);
		if (this.isHeld(side)) {
			if (breakCost < Infinity) visit(side, STEP_COST + breakCost, 'walk', breakCost);
		} else if (breakCost === 0) {
			const land = this.landing(side);
			if (land !== null) visit(land, STEP_COST + ((feet - land) / this.layer) * FALL_COST_PER_BLOCK, 'fall', 0);
		}
		const up = side + this.layer;
		if (up >= this.bodies.length || !this.isHeld(up)) return;
		const upCost = roomAbove + this.feetCost(up) + this.headCost(up + this.layer);
		if (upCost < Infinity) visit(up, UP_COST + upCost, 'up', upCost);
	}

	private visitJump(feet: number, x: number, y: number, dx: number, dy: number, visit: Visit) {
		const { size } = this.grid;
		for (let gap = 1; gap <= this.jumpGap; gap++) {
			const over = feet + gap * (dy * size + dx);
			if (!isOnPlot(size, x + dx * (gap + 1), y + dy * (gap + 1)) || !this.isClear(over) || this.isHeld(over)) return;
			const to = over + dy * size + dx;
			if (this.canStand(to)) visit(to, gap + 1 + JUMP_EXTRA_COST, 'jump', 0);
		}
	}

	private visitUpAndDown(feet: number, visit: Visit) {
		const above = feet + this.layer;
		const below = feet - this.layer;
		if (above < this.bodies.length && this.bodies[feet] === BODY.climb && this.isHeld(above)) {
			const cost = this.feetCost(above) + this.headCost(above + this.layer);
			if (cost < Infinity) visit(above, CLIMB_COST + cost, 'climb', cost);
		}
		if (below < 0) return;
		if (this.bodies[below] === BODY.climb) visit(below, CLIMB_COST, 'climb-down', 0);
		if (this.bodies[below] === BODY.closed) {
			const land = this.landingAfterBreak(below);
			if (land !== null) visit(land, STEP_COST + this.breakCosts[below], 'break-floor', this.breakCosts[below]);
		}
	}

	private landingAfterBreak(floor: number): number | null {
		let at = floor;
		while (at >= this.layer && this.bodies[at - this.layer] === BODY.open) at -= this.layer;
		return at;
	}

	/** Finds the cheapest way from any of the starts to every place, or only until it reaches the goal. */
	search(starts: Iterable<number>, goal: number | null, { extraCost, isOpenOnly = false, startCosts, skip }: SearchOptions = {}): Search {
		const costs = new Float32Array(this.bodies.length).fill(Infinity);
		const cameFrom = new Int32Array(this.bodies.length).fill(-1);
		const moveKinds = new Uint8Array(this.bodies.length);
		const heap = new MinHeap();
		for (const start of starts) {
			costs[start] = startCosts?.get(start) ?? 0;
			heap.push(start, costs[start]);
		}
		while (heap.size) {
			const { value: feet, cost } = heap.pop();
			if (cost > costs[feet]) continue;
			if (feet === goal) break;
			this.forEachMove(feet, (to, moveCost, kind, breaking) => {
				if (isOpenOnly && breaking > 0) return;
				const total = Math.fround(cost + moveCost + (extraCost?.[to] ?? 0));
				if (total >= costs[to]) return;
				if (skip) {
					const broken = skip.broken[feet] + breaking;
					if (!skipsSteps(skip.openCosts[to], total - broken)) return;
					skip.broken[to] = broken;
				}
				costs[to] = total;
				cameFrom[to] = feet;
				moveKinds[to] = MOVE_KINDS.indexOf(kind);
				heap.push(to, total);
			});
		}
		return { costs, cameFrom, moveKinds };
	}

	/** The cheapest way that breaks a block to skip a part of the open way. A block that skips nothing does not count. */
	searchBreaking(starts: number[], goal: number): { cost: number; moves: Move[] } | null {
		const open = this.search(starts, null, { isOpenOnly: true });
		const doors = new Map<number, { cost: number; from: number; kind: MoveKind }>();
		const broken = new Float32Array(this.bodies.length);
		open.costs.forEach((cost, feet) => {
			if (cost === Infinity) return;
			this.forEachMove(feet, (to, moveCost, kind, breaking) => {
				const total = Math.fround(cost + moveCost);
				if (!breaking || total >= (doors.get(to)?.cost ?? Infinity) || !skipsSteps(open.costs[to], total - breaking)) return;
				doors.set(to, { cost: total, from: feet, kind });
				broken[to] = breaking;
			});
		});
		const inside = this.search(doors.keys(), goal, { startCosts: new Map([...doors].map(([to, { cost }]) => [to, cost])), skip: { openCosts: open.costs, broken } });
		if (inside.costs[goal] === Infinity) return null;
		const after = this.movesTo(inside, goal);
		const entry = after[0]?.from ?? goal;
		const { from, kind } = doors.get(entry)!;
		return { cost: inside.costs[goal], moves: [...this.movesTo(open, from), this.toMove(from, entry, kind), ...after] };
	}

	/** The moves from the start to a place that a search reached. */
	movesTo(search: Search, goal: number): Move[] {
		const moves: Move[] = [];
		for (let to = goal; search.cameFrom[to] >= 0; to = search.cameFrom[to]) {
			const from = search.cameFrom[to];
			moves.push(this.toMove(from, to, MOVE_KINDS[search.moveKinds[to]]));
		}
		return moves.reverse();
	}

	private toMove(from: number, to: number, kind: MoveKind): Move {
		const falls = kind === 'fall' || kind === 'break-floor';
		return { from, to, kind, breaks: this.breaksOf(from, to, kind), drop: falls ? Math.floor(from / this.layer) - Math.floor(to / this.layer) : 0 };
	}

	private breaksOf(from: number, to: number, kind: MoveKind): number[] {
		if (kind === 'break-floor') return [from - this.layer];
		if (kind === 'fall' || kind === 'jump' || kind === 'climb-down') return [];
		const broken = this.feetCost(to) > 0 ? [to] : [];
		if (this.headCost(to + this.layer) > 0) broken.unshift(to + this.layer);
		if (kind === 'up' && this.headCost(from + 2 * this.layer) > 0) broken.unshift(from + 2 * this.layer);
		return broken;
	}

	breakCost(index: number): number {
		return this.breakCosts[index];
	}
}

/** With fewer steps than this, to break a block is no shortcut. */
const MIN_SKIP = 4;
/** `walked` is the cost of the way so far, without the blocks that it broke. */
const skipsSteps = (openCost: number, walked: number): boolean => openCost - walked >= MIN_SKIP;

const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
const isOnPlot = (size: number, x: number, y: number): boolean => x >= 0 && y >= 0 && x < size && y < size;

