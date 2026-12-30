// A small set of tools to describe a base in code. The samples use it.
// x and y count from the middle of the plot, and z from the ground: z 0 is the first layer above it.
import { FITTINGS, RAMP } from '../config/blocks.ts';
import type { GameData } from '../config/blocks.ts';
import { block, EMPTY, firstMaterial, fitting, isBlock, shapeOf, withMaterials } from './cell.ts';
import { rectPlaces } from './edit.ts';
import { finished } from './growth.ts';
import { airAt, copyGrid, GROUND, indexOf, newGrid } from './grid.ts';
import type { Grid } from './grid.ts';
import { cellsOfWay, isProblem, planPath, putPath } from './path.ts';
import type { PathEdge } from './path.ts';
import { makeSteady } from './steady.ts';
import { wrapPillar } from './wrap.ts';

export type Point = readonly [x: number, y: number, z: number];

export class Site {
	material = 0;
	private grid: Grid;
	/** The base of the last horde. */
	private before: Grid | null = null;
	private readonly keepFree = new Set<number>();

	constructor(size: number) {
		this.grid = newGrid(size);
	}

	at([x, y, z]: Point): number {
		const middle = this.grid.size >> 1;
		return indexOf(this.grid.size, x + middle, y + middle, z + GROUND);
	}

	block = (shape = 0, turn = 0, tilt = 0): number => block(this.material, shape, turn, this.material, tilt);

	put(point: Point, cell = this.block()) {
		this.grid.cells[this.at(point)] = cell;
	}

	private forEachIn([x0, y0, z0]: Point, [x1, y1, z1]: Point, onlyWalls: boolean, visit: (point: Point) => void) {
		for (let z = z0; z <= z1; z++) for (const { x, y } of rectPlaces({ x0, y0, x1, y1 }, onlyWalls)) visit([x, y, z]);
	}

	fill(from: Point, to: Point, cell = this.block()) {
		this.forEachIn(from, to, false, (point) => this.put(point, cell));
	}

	walls(from: Point, to: Point, cell = this.block()) {
		this.forEachIn(from, to, true, (point) => this.put(point, cell));
	}

	/** Takes blocks out, or digs under the ground. No pillar goes there later. */
	clear(from: Point, to: Point = from) {
		this.forEachIn(from, to, false, (point) => {
			this.put(point, airAt(this.grid.size, this.at(point)));
			this.keepFree.add(this.at(point));
		});
	}

	/** Puts a fitting on each place that is still free. */
	fit(id: string, from: Point, to: Point = from, turn = 0) {
		const kind = FITTINGS.findIndex((known) => known.id === id);
		this.forEachIn(from, to, false, (point) => {
			if (this.grid.cells[this.at(point)] === EMPTY || point[2] < 0) this.put(point, fitting(kind, turn));
		});
	}

	/** A path for zombies through these points. The z is where their feet are. */
	path(points: Point[], edge: PathEdge = 'open', width = 1) {
		const middle = this.grid.size >> 1;
		const plan = planPath(this.grid, points.map(([x, y, z]) => ({ x: x + middle, y: y + middle, z: z + GROUND })), { material: this.material, later: this.material, width, edge });
		if (isProblem(plan)) throw new Error(`The path ${JSON.stringify(points)} does not work: ${JSON.stringify(plan)}`);
		this.grid = putPath(this.grid, plan);
		for (const index of plan.free) this.keepFree.add(index);
	}

	/** Puts plates around the pillar at a point. */
	wrap(point: Point) {
		this.grid = wrapPillar(this.grid, this.at(point), this.material).grid;
	}

	/** Puts plates around every tall bare pillar that stands on the ground. Around a short one, they would block the start of a ramp. */
	wrapAll() {
		const { size } = this.grid;
		const first = GROUND * size * size;
		for (let column = 0; column < size * size; column++) if (isBarePillar(this.grid, first + column)) this.grid = wrapPillar(this.grid, first + column, this.material).grid;
	}

	/** Gives every weaker block this material. */
	upgrade(material: number, test: (point: Point) => boolean = () => true) {
		this.material = material;
		const middle = this.grid.size >> 1;
		const { size } = this.grid;
		this.grid.cells.forEach((cell, index) => {
			if (!isBlock(cell) || firstMaterial(cell) >= material) return;
			const point: Point = [(index % size) - middle, (Math.floor(index / size) % size) - middle, Math.floor(index / size ** 2) - GROUND];
			if (test(point)) this.grid.cells[index] = withMaterials(cell, material, material);
		});
	}

	/** Ends a day: adds the pillars it needs and gives the grid. The next day goes on from there. */
	finishDay(data: GameData, rooms: Point[] = []): Grid {
		for (const index of cellsOfWay(this.grid.size, rooms.map((point) => this.at(point)))) this.keepFree.add(index);
		const grid = makeSteady(this.grid, { material: this.material, data, keepFree: this.keepFree, before: this.before });
		this.before = finished(grid);
		this.grid = copyGrid(this.before);
		return grid;
	}

	ramp = (turn: number): number => this.block(RAMP, turn);
}

const TALL = 5;

/** A block on the ground with nothing next to it, and enough blocks on top of it. */
function isBarePillar(grid: Grid, index: number): boolean {
	const { size, cells } = grid;
	const isFull = (at: number) => isBlock(cells[at]) && shapeOf(cells[at]) === 0;
	return Array.from({ length: TALL }, (_, up) => index + up * size * size).every(isFull) && [1, -1, size, -size].every((side) => !cells[index + side]);
}
