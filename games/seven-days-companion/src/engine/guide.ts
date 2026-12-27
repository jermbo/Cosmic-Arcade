// The build guide: one step at a time, in an order where nothing falls.
// Dig first. Then go up layer by layer: supports, then work out from them. Upgrades come last.
// With a base from the last horde, only the changes are steps: old blocks get stronger first, and what goes away goes last.
import type { GameData } from '../config/blocks.ts';
import { DUG, EMPTY, firstMaterial, isBlock, isFitting, isThing, lastMaterial, withMaterials } from './cell.ts';
import { finished, isSameKind } from './growth.ts';
import { airAt, copyGrid, GROUND, isSolid, LAYERS, newGrid, spotOf } from './grid.ts';
import type { Grid } from './grid.ts';
import { findFalling, findPillars } from './stability.ts';

export type StepKind = 'dig' | 'support' | 'span' | 'hang' | 'fitting' | 'upgrade' | 'take-out';

export interface StepCell {
	index: number;
	/** 1 goes first, then 2, and so on. 0 means any order is safe. */
	order: number;
}

export interface Step {
	kind: StepKind;
	z: number;
	cells: StepCell[];
	/** How many blocks fall at the end of this step. They need a temporary pillar. */
	falls: number;
	/** Which trip of this part of the layer it is, when the part is split. */
	trip: number;
	trips: number;
}

export interface Guide {
	steps: Step[];
	/** The blocks that touch nothing, so the guide cannot place them. */
	floating: number[];
}

type Phase = 'dig' | 'build' | 'upgrade' | 'take-out';
export const phaseOf = (kind: StepKind): Phase => (kind === 'dig' || kind === 'upgrade' || kind === 'take-out' ? kind : 'build');

/** A check mark is one number: the phase and the cell. */
const PHASE_ROOM = 1_000_000;
const PHASES: Phase[] = ['build', 'dig', 'upgrade', 'take-out'];
export const MARK_COUNT = PHASE_ROOM * PHASES.length;
export const markOf = (kind: StepKind, index: number): number => PHASES.indexOf(phaseOf(kind)) * PHASE_ROOM + index;
export const cellOfMark = (mark: number): number => mark % PHASE_ROOM;

/** `before` is the finished base of the last horde, on a plot of the same size. */
export function planGuide(grid: Grid, data: GameData, tripSize: number, before: Grid | null = null): Guide {
	return new Planner(grid, data, tripSize, before).plan();
}

class Planner {
	private readonly layer: number;
	private readonly pillars: Uint8Array;
	/** The base as it is after each step. */
	private readonly placed: Grid;
	private readonly steps: Step[] = [];
	private readonly grid: Grid;
	private readonly data: GameData;
	private readonly tripSize: number;

	constructor(grid: Grid, data: GameData, tripSize: number, before: Grid | null) {
		this.grid = grid;
		this.data = data;
		this.tripSize = tripSize;
		this.layer = grid.size * grid.size;
		this.pillars = findPillars(grid);
		this.placed = before ? copyGrid(finished(before)) : newGrid(grid.size);
	}

	plan(): Guide {
		this.dig();
		this.upgrade();
		const floating = this.build();
		this.upgrade();
		this.takeOut();
		return { steps: this.steps, floating };
	}

	private cellsOfLayer(z: number, test: (cell: number, index: number) => boolean): number[] {
		const found: number[] = [];
		for (let index = z * this.layer; index < (z + 1) * this.layer; index++) if (test(this.grid.cells[index], index)) found.push(index);
		return found;
	}

	private dig() {
		for (let z = GROUND - 1; z >= 0; z--) {
			const cells = this.cellsOfLayer(z, (cell, index) => cell !== EMPTY && this.placed.cells[index] === EMPTY);
			this.addSteps('dig', z, anyOrder(cells), (index) => (this.placed.cells[index] = DUG));
		}
	}

	private place = (index: number) => {
		this.placed.cells[index] = this.grid.cells[index];
	};

	/** False when the same block stands there from the last horde. It can still get stronger later. */
	private isNew = (index: number): boolean => !isSameKind(this.placed.cells[index], this.grid.cells[index]);

	/** Returns the blocks that nothing touches. */
	private build(): number[] {
		let waiting: number[] = [];
		for (let z = 0; z < LAYERS; z++) {
			this.addSteps('support', z, anyOrder(this.cellsOfLayer(z, (cell, index) => isBlock(cell) && this.pillars[index] === 1 && this.isNew(index))), this.place);
			const span = this.workOut(this.cellsOfLayer(z, (cell, index) => isBlock(cell) && !this.pillars[index] && this.isNew(index)));
			this.addSteps('span', z, span.reached, this.place);
			waiting = this.hang([...waiting, ...span.left], z);
			this.addSteps('fitting', z, anyOrder(this.cellsOfLayer(z, (cell, index) => isFitting(cell) && this.isNew(index))), this.place);
		}
		return waiting;
	}

	/** Blocks of lower layers that only a block above them can hold. */
	private hang(waiting: number[], z: number): number[] {
		let left = waiting;
		for (let lower = z; lower >= 0 && left.length; lower--) {
			const here = left.filter((index) => Math.floor(index / this.layer) === lower);
			if (!here.length) continue;
			const { reached } = this.workOut(here);
			if (!reached.length) continue;
			this.addSteps('hang', lower, reached, this.place);
			const done = new Set(reached.map((cell) => cell.index));
			left = left.filter((index) => !done.has(index));
		}
		return left;
	}

	/** Everything that stands and is still weaker than it will be. */
	private upgrade() {
		for (let z = 0; z < LAYERS; z++) {
			const cells = this.cellsOfLayer(z, (cell, index) => isBlock(cell) && !this.isNew(index) && firstMaterial(this.placed.cells[index]) < lastMaterial(cell));
			const supportsFirst = [...cells].sort((a, b) => this.pillars[b] - this.pillars[a]);
			this.addSteps('upgrade', z, anyOrder(supportsFirst), (index) => {
				const last = lastMaterial(this.grid.cells[index]);
				this.placed.cells[index] = withMaterials(this.grid.cells[index], last, last);
			});
		}
	}

	/** From the top down, so nothing hangs in the air on the way. */
	private takeOut() {
		for (let z = LAYERS - 1; z >= 0; z--) {
			const cells = this.cellsOfLayer(z, (cell, index) => !isThing(cell) && isThing(this.placed.cells[index]));
			this.addSteps('take-out', z, anyOrder(cells), (index) => (this.placed.cells[index] = airAt(this.grid.size, index)));
		}
	}

	/** Gives each block a number: 1 touches something that holds, 2 touches a 1, and so on. */
	private workOut(cells: number[]): { reached: StepCell[]; left: number[] } {
		const reached: StepCell[] = [];
		const open = new Set(cells);
		const isDone = new Set<number>();
		let ring = cells.filter((index) => this.touchesPlaced(index));
		for (let order = 1; ring.length; order++) {
			for (const index of ring) {
				open.delete(index);
				isDone.add(index);
				reached.push({ index, order });
			}
			const next = new Set<number>();
			for (const index of ring) for (const side of this.sidesOf(index)) if (open.has(side)) next.add(side);
			ring = [...next].sort((a, b) => a - b);
		}
		return { reached, left: [...open] };
	}

	private sidesOf(index: number): number[] {
		const { size } = this.grid;
		const { x, y } = spotOf(size, index);
		const sides: number[] = [];
		if (x > 0) sides.push(index - 1);
		if (x < size - 1) sides.push(index + 1);
		if (y > 0) sides.push(index - size);
		if (y < size - 1) sides.push(index + size);
		return sides;
	}

	private touchesPlaced(index: number): boolean {
		const near = this.sidesOf(index);
		if (index >= this.layer) near.push(index - this.layer);
		if (index + this.layer < this.placed.cells.length) near.push(index + this.layer);
		return near.some((other) => isSolid(this.placed, other));
	}

	/** Splits a part of a layer into trips, and checks the base after each one. */
	private addSteps(kind: StepKind, z: number, cells: StepCell[], apply: (index: number) => void) {
		if (!cells.length) return;
		const trips = Math.max(1, Math.ceil(cells.length / this.tripSize));
		// Even trips: 45 blocks at 40 a trip are 23 and 22, not 40 and 5.
		const size = Math.ceil(cells.length / trips);
		for (let trip = 0; trip < trips; trip++) {
			const part = cells.slice(trip * size, (trip + 1) * size);
			for (const { index } of part) apply(index);
			const falls = kind === 'dig' || kind === 'fitting' ? 0 : findFalling(this.placed, 'first', this.data).length;
			this.steps.push({ kind, z, cells: part, falls, trip: trip + 1, trips });
		}
	}
}

const anyOrder = (cells: number[]): StepCell[] => cells.map((index) => ({ index, order: 0 }));

/** The base as it looks when the steps before `count` are done. */
export function gridAfter(grid: Grid, steps: Step[], count: number, before: Grid | null = null): Grid {
	const built = before ? copyGrid(finished(before)) : newGrid(grid.size);
	for (const step of steps.slice(0, count)) {
		for (const { index } of step.cells) built.cells[index] = step.kind === 'take-out' ? airAt(grid.size, index) : cellAfter(step.kind, grid.cells[index]);
	}
	return built;
}

function cellAfter(kind: Exclude<StepKind, 'take-out'>, cell: number): number {
	if (kind === 'dig') return DUG;
	if (kind === 'upgrade') return withMaterials(cell, lastMaterial(cell), lastMaterial(cell));
	return cell;
}

/** Keeps only the marks of cells that did not change. */
export function keepMarks(marks: Iterable<number>, before: Grid, after: Grid): Set<number> {
	if (before.size !== after.size) return new Set();
	return new Set([...marks].filter((mark) => before.cells[cellOfMark(mark)] === after.cells[cellOfMark(mark)]));
}

export const countThings = (grid: Grid): number => grid.cells.reduce((count, cell) => count + (isThing(cell) ? 1 : 0), 0);
