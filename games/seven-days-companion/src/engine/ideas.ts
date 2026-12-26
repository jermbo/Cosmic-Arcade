// The idea generator: a base from a few choices, with pillars where it needs them.
import { DOOR, FITTINGS, LADDER, SPIKES } from '../config/blocks.ts';
import type { GameData } from '../config/blocks.ts';
import { block, EMPTY, fitting } from './cell.ts';
import { GROUND, indexOf, isInside, LAYERS, newGrid, PLOT_SIZES } from './grid.ts';
import type { Grid } from './grid.ts';
import { planGuide } from './guide.ts';
import { addPillars } from './pillars.ts';
import { WalkMap } from './walk.ts';

export const IDEA_CHOICES = {
	type: { combo: 'Home and horde', home: 'Home base', horde: 'Horde base' },
	plan: { square: 'Square', cross: 'Cross', octagon: 'Octagon', court: 'Courtyard', ell: 'L shape' },
	roof: { flat: 'Flat, low wall', step: 'Stepped', open: 'Plain flat' },
	way: { ramp: 'Straight ramp', gap: 'Bridge with a gap', corner: 'Ramp around a corner' },
} as const;

export const FALLS = [0, 6, 10, 14, 18] as const;

export interface IdeaOptions {
	type: keyof typeof IDEA_CHOICES.type;
	plan: keyof typeof IDEA_CHOICES.plan;
	storeys: 1 | 2 | 3;
	roof: keyof typeof IDEA_CHOICES.roof;
	way: keyof typeof IDEA_CHOICES.way;
	/** How many blocks the base is above the ground, so a zombie falls that far. */
	fall: number;
	material: number;
}

export interface Idea {
	name: string;
	grid: Grid;
	/** The cell where the player stands. */
	spot: number;
}

const pick = <Value>(list: readonly Value[], random: () => number): Value => list[Math.floor(random() * list.length)];
const keysOf = <Choices extends object>(choices: Choices) => Object.keys(choices) as (keyof Choices)[];

export function randomOptions(random: () => number = Math.random): IdeaOptions {
	return {
		type: pick(keysOf(IDEA_CHOICES.type), random),
		plan: pick(keysOf(IDEA_CHOICES.plan), random),
		storeys: pick([1, 2, 3] as const, random),
		roof: pick(keysOf(IDEA_CHOICES.roof), random),
		way: pick(keysOf(IDEA_CHOICES.way), random),
		fall: pick(FALLS, random),
		material: pick([0, 1, 2, 3], random),
	};
}

export function makeIdea(options: IdeaOptions, data: GameData): Idea {
	return new IdeaBuilder(options, data).make();
}

const WOOD = 0;
const RAMP = 1;
const POLE = 3;
const HALF = 4;
/** The base is 9 blocks wide: 4 on each side of its middle. */
const HALF_WIDTH = 4;
const FLAT_BEFORE_CORNER = 3;
const PILLAR_EVERY = 4;
/** A low ramp is solid. A high one stands on pillars. */
const SOLID_RAMP_HEIGHT = 5;

interface WayCell {
	x: number;
	y: number;
	/** The layer of the ramp or the flat block, from the ground up. */
	z: number;
	/** The direction the ramp goes up in. Null for a flat block. */
	turn: number | null;
}

class IdeaBuilder {
	private readonly options: IdeaOptions;
	private readonly data: GameData;
	private readonly grid: Grid;
	private readonly middleX: number;
	private readonly middleY: number;
	/** How deep each cell of the floor plan is: 1 at the outer wall, 0 outside. */
	private readonly depths: number[][];

	constructor(options: IdeaOptions, data: GameData) {
		// With one storey the way in leads to the roof, so a stepped roof would close it.
		const hasClosedRoof = options.type === 'combo' && options.storeys === 1 && options.roof === 'step';
		this.options = hasClosedRoof ? { ...options, roof: 'flat' } : options;
		this.data = data;
		const { size, middleY } = this.choosePlot();
		this.grid = newGrid(size);
		this.middleX = size >> 1;
		this.middleY = middleY;
		this.depths = this.measureDepths();
	}

	private get roomHeight(): number {
		return this.options.storeys === 3 ? 2 : 3;
	}

	/** The layer of the floor that the way in leads to. */
	private get entryLayer(): number {
		const { type, storeys, fall } = this.options;
		return fall + (type === 'horde' ? Math.min(4, storeys + 1) : this.roomHeight + 1);
	}

	/** The smallest plot with room for the way in, and where the middle of the base goes on it. */
	private choosePlot(): { size: number; middleY: number } {
		const { type, way } = this.options;
		const edge = HALF_WIDTH + 1;
		if (type === 'home') return { size: PLOT_SIZES[0], middleY: PLOT_SIZES[0] >> 1 };
		if (way === 'corner') {
			const size = PLOT_SIZES.find((plot) => (plot >> 1) - 1 + (plot >> 1) >= this.entryLayer + 2) ?? PLOT_SIZES[3];
			return { size: Math.max(size, 31), middleY: Math.max(size, 31) >> 1 };
		}
		const length = edge + this.entryLayer + 1 + (way === 'gap' ? 4 : 0);
		const size = PLOT_SIZES.find((plot) => plot - 1 - length >= edge) ?? PLOT_SIZES[3];
		return { size, middleY: Math.min(size >> 1, size - 1 - length) };
	}

	private isInPlan(x: number, y: number): boolean {
		const right = x - this.middleX;
		const front = y - this.middleY;
		const [wide, deep] = [Math.abs(right), Math.abs(front)];
		if (wide > HALF_WIDTH || deep > HALF_WIDTH) return false;
		return {
			square: true,
			cross: wide <= 2 || deep <= 2,
			octagon: wide + deep <= 6,
			court: wide > 1 || deep > 1,
			ell: right <= 0 || front >= 0,
		}[this.options.plan];
	}

	private measureDepths(): number[][] {
		const { size } = this.grid;
		const unknown = 9;
		const depths: number[][] = Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => (this.isInPlan(x, y) ? unknown : 0)));
		const isNextTo = (x: number, y: number, depth: number) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => (depths[y + dy]?.[x + dx] ?? 0) < depth));
		for (let depth = 1; depth <= HALF_WIDTH + 1; depth++) {
			for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (depths[y][x] === unknown && isNextTo(x, y, depth)) depths[y][x] = depth;
		}
		return depths;
	}

	private depthAt = (x: number, y: number): number => this.depths[y]?.[x] ?? 0;

	private put(x: number, y: number, z: number, cell: number) {
		if (isInside(this.grid.size, x, y, z + GROUND)) this.grid.cells[indexOf(this.grid.size, x, y, z + GROUND)] = cell;
	}

	private at(x: number, y: number, z: number): number {
		return isInside(this.grid.size, x, y, z + GROUND) ? this.grid.cells[indexOf(this.grid.size, x, y, z + GROUND)] : EMPTY;
	}

	private build(x: number, y: number, z: number, shape = 0, turn = 0, material = this.options.material) {
		this.put(x, y, z, block(material, shape, turn));
	}

	private forEachInPlan(visit: (x: number, y: number, depth: number) => void) {
		this.depths.forEach((row, y) => row.forEach((depth, x) => depth && visit(x, y, depth)));
	}

	make(): Idea {
		const { type, plan, fall, material } = this.options;
		const way = type === 'home' ? [] : this.planWay();
		if (type === 'horde') this.buildPlatform();
		else this.buildHouse();
		this.buildLegs();
		this.buildWay(way);
		const grid = this.steady(addPillars(this.grid, material, 'first', this.data).grid);
		this.grid.cells.set(grid.cells);
		this.furnish(way);
		return {
			name: `${IDEA_CHOICES.plan[plan]} ${IDEA_CHOICES.type[type].toLowerCase()}${fall ? `, ${fall} high` : ''}`,
			grid: this.grid,
			spot: this.playerSpot(),
		};
	}

	/** Adds pillars until every step of the build guide stands too, not only the finished base. */
	private steady(grid: Grid): Grid {
		let current = grid;
		for (let turn = 0; turn < 6; turn++) {
			const guide = planGuide(current, this.data, Infinity);
			const bad = guide.steps.findIndex((step) => step.falls > 0);
			if (bad < 0) return current;
			current = this.supportStep(current, guide.steps.slice(0, bad + 1).flatMap((step) => step.cells.map((cell) => cell.index)));
		}
		return current;
	}

	private supportStep(grid: Grid, built: number[]): Grid {
		const partial = newGrid(grid.size);
		for (const index of built) partial.cells[index] = grid.cells[index];
		const helped = addPillars(partial, this.options.material, 'first', this.data).grid;
		const next = { size: grid.size, cells: grid.cells.slice() };
		helped.cells.forEach((cell, index) => {
			if (cell && !next.cells[index]) next.cells[index] = cell;
		});
		return next;
	}

	/** An outer corner of the floor plan. */
	private isCorner(x: number, y: number): boolean {
		const isEnd = (before: number, after: number) => before > 0 !== after > 0;
		return isEnd(this.depthAt(x - 1, y), this.depthAt(x + 1, y)) && isEnd(this.depthAt(x, y - 1), this.depthAt(x, y + 1));
	}

	private buildPlatform() {
		const { storeys, roof, fall } = this.options;
		const floor = fall + Math.min(4, storeys + 1);
		const frontEdge = this.middleY + HALF_WIDTH;
		this.forEachInPlan((x, y, depth) => {
			const isPost = this.isCorner(x, y) || (x === this.middleX && y === this.middleY);
			if (isPost) for (let z = 0; z < floor + 4; z++) this.build(x, y, z, z > floor ? POLE : 0);
			this.build(x, y, floor);
			const isWayIn = x === this.middleX && y === frontEdge;
			if (depth === 1 && !isPost && !isWayIn) this.build(x, y, floor + 1, HALF);
			if (roof !== 'open') this.build(x, y, floor + 4, 0, 0, WOOD);
		});
		if (roof === 'step') this.buildSteps(floor + 5, 2, 2);
	}

	private buildHouse() {
		const { storeys, roof, fall, type } = this.options;
		const height = this.roomHeight;
		const top = fall + (height + 1) * storeys;
		this.forEachInPlan((x, y, depth) => {
			this.build(x, y, fall);
			for (let storey = 0; storey < storeys; storey++) {
				const floor = fall + storey * (height + 1);
				if (depth === 1) for (let z = 1; z <= height; z++) this.build(x, y, floor + z, z === 2 && this.isWindow(x, y) ? POLE : 0);
				this.build(x, y, floor + height + 1, 0, 0, depth === 1 ? this.options.material : WOOD);
			}
			if (roof === 'flat' && depth === 1) this.build(x, y, top + 1, (x + y) % 2 ? HALF : 0);
		});
		if (roof === 'step') this.buildSteps(top + 1, 1, 2);
		this.buildLadder(top);
		this.buildDoor();
		if (type === 'combo') this.openWall();
	}

	private isWindow(x: number, y: number): boolean {
		const isInRow = (this.depthAt(x - 1, y) && this.depthAt(x + 1, y)) || (this.depthAt(x, y - 1) && this.depthAt(x, y + 1));
		return Boolean(isInRow) && (x + y) % 2 === 0;
	}

	private buildSteps(from: number, firstDepth: number, width: number) {
		for (let step = 0; step < HALF_WIDTH; step++) {
			this.forEachInPlan((x, y, depth) => {
				if (depth >= step + firstDepth && depth < step + firstDepth + width) this.build(x, y, from + step, 0, 0, WOOD);
			});
		}
	}

	/** The ladder inside, from the lowest floor to the roof. */
	private buildLadder(top: number) {
		const { roof, fall } = this.options;
		let place: { x: number; y: number } | null = null;
		this.forEachInPlan((x, y, depth) => {
			if (!place && depth === 2 && this.depthAt(x, y - 1) === 1 && Math.abs(x - this.middleX) > 1) place = { x, y };
		});
		if (!place) return;
		const { x, y } = place as { x: number; y: number };
		for (let z = fall + 1; z <= (roof === 'step' ? top - 1 : top); z++) this.put(x, y, z, fitting(LADDER));
	}

	private buildDoor() {
		const { type, fall } = this.options;
		const isFront = type === 'home';
		const y = this.middleY + (isFront ? HALF_WIDTH : -HALF_WIDTH);
		for (const z of [1, 2]) this.put(this.middleX, y, fall + z, fitting(DOOR));
		if (!fall) return;
		// A ladder outside leads up to the door.
		const outside = y + (isFront ? 1 : -1);
		for (let z = 0; z <= fall; z++) this.build(this.middleX, y, z);
		for (let z = 0; z <= fall + 1; z++) this.put(this.middleX, outside, z, fitting(LADDER, isFront ? 0 : 2));
	}

	private openWall() {
		const y = this.middleY + HALF_WIDTH;
		for (const z of [1, 2]) this.put(this.middleX, y, this.entryLayer + z, EMPTY);
	}

	private buildLegs() {
		for (let z = 0; z < this.options.fall; z++) this.forEachInPlan((x, y) => this.isCorner(x, y) && this.build(x, y, z));
	}

	/** The way in, from the base down to the ground. */
	private planWay(): WayCell[] {
		const { way } = this.options;
		const { size } = this.grid;
		const cells: WayCell[] = [];
		let [x, y, z] = [this.middleX, this.middleY + HALF_WIDTH + 1, this.entryLayer];
		const goFront = { dx: 0, dy: 1, up: 0 };
		const goRight = { dx: 1, dy: 0, up: 3 };
		const goBack = { dx: 0, dy: -1, up: 2 };
		let heading = way === 'corner' ? goRight : goFront;

		const flatCells = { ramp: 0, gap: 4, corner: FLAT_BEFORE_CORNER }[way];
		for (let flat = 0; flat < flatCells; flat++, y++) if (way !== 'gap' || flat !== 2) cells.push({ x, y, z, turn: null });
		if (way === 'corner') {
			y--;
			x++;
		}
		while (z >= 0) {
			if (heading === goRight && x >= size - 2 && z > 0) {
				cells.push({ x, y, z: z - 1, turn: null });
				heading = goBack;
				y--;
				z--;
			}
			cells.push({ x, y, z, turn: heading.up });
			x += heading.dx;
			y += heading.dy;
			z--;
		}
		return cells;
	}

	private buildWay(way: WayCell[]) {
		const isSolid = this.entryLayer <= SOLID_RAMP_HEIGHT;
		way.forEach(({ x, y, z, turn }, position) => {
			this.put(x, y, z, turn === null ? block(this.options.material) : block(this.options.material, RAMP, turn));
			// A ramp only touches the next one at an edge. The block under it joins them.
			const lowest = isSolid || position % PILLAR_EVERY === PILLAR_EVERY - 1 ? 0 : Math.max(0, z - 1);
			for (let below = lowest; below < z; below++) this.build(x, y, below);
		});
	}

	/** What goes in last, so no pillar has to go around it: spikes and furniture. */
	private furnish(way: WayCell[]) {
		const { type, fall } = this.options;
		if (type !== 'home') this.placeSpikes(way);
		if (type === 'horde') return;
		const free: { x: number; y: number }[] = [];
		this.forEachInPlan((x, y, depth) => {
			const isNextToLadder = [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]].some(([dx, dy]) => this.at(x + dx, y + dy, fall + 1) === fitting(LADDER));
			if (depth === 2 && Math.abs(x - this.middleX) > 1 && this.at(x, y, fall + 1) === EMPTY && !isNextToLadder) free.push({ x, y });
		});
		const furniture = ['storage', 'storage', 'workstation', 'workstation', 'bed'];
		furniture.forEach((id, position) => {
			const place = free[Math.floor(((position + 0.5) * free.length) / furniture.length)];
			if (place) this.put(place.x, place.y, fall + 1, fitting(FITTINGS.findIndex((known) => known.id === id)));
		});
	}

	private placeSpikes(way: WayCell[]) {
		for (const { x, y, z } of way) {
			if (z < 2) continue;
			for (const [dx, dy] of [[-1, 0], [1, 0], [-2, 0], [2, 0], [0, 1], [0, -1]]) {
				const isFree = this.at(x + dx, y + dy, 0) === EMPTY && !this.depthAt(x + dx, y + dy);
				if (isFree && (x + dx + y + dy) % 2) this.put(x + dx, y + dy, 0, fitting(SPIKES));
			}
		}
	}

	/** The free place nearest to the middle of the floor where the player fights. */
	private playerSpot(): number {
		const { type, fall } = this.options;
		const { size } = this.grid;
		const layer = GROUND + (type === 'home' ? fall : this.entryLayer) + 1;
		const map = new WalkMap(this.grid, 'first', this.data);
		let best = indexOf(size, this.middleX, this.middleY, layer);
		let bestDistance = Infinity;
		this.forEachInPlan((x, y, depth) => {
			const index = indexOf(size, x, y, Math.min(LAYERS - 1, layer));
			const distance = Math.hypot(x - this.middleX, y - this.middleY - 2);
			if (depth < 2 || distance >= bestDistance || !map.canStand(index)) return;
			best = index;
			bestDistance = distance;
		});
		return best;
	}
}

