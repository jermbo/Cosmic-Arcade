// Will it stand? A block with solid blocks under it down to the ground always holds.
// Every other block passes its mass sideways to one that does. Where two blocks touch, the weaker
// one sets the limit. This is a max flow problem, and it is solved with Dinic's algorithm.
import type { GameData } from '../config/blocks.ts';
import { isBlock, materialOf } from './cell.ts';
import type { Stage } from './cell.ts';
import { airAt, copyGrid, GROUND, isEarth, spotOf } from './grid.ts';
import type { Grid } from './grid.ts';

export const HOLD = { none: 0, pillar: 1, safe: 2, close: 3, falls: 4 } as const;

export interface StabilityReport {
	/** One HOLD number for each cell. */
	holds: Uint8Array;
	blocks: number;
	falls: number;
	close: number;
}

/** "Close" starts at 75% of the limit, so the check runs again with 1 / 0.75 of the mass. */
const CLOSE_SCALE = 1 / 0.75;
const NO_LIMIT = 1e9;
const TINY = 1e-6;

/** The blocks with solid blocks under them, down to the ground. */
export function findPillars(grid: Grid): Uint8Array {
	const layer = grid.size * grid.size;
	const pillars = new Uint8Array(grid.cells.length);
	for (let index = 0; index < pillars.length; index++) {
		if (!isBlock(grid.cells[index])) continue;
		const below = index - layer;
		if (below < 0 || pillars[below] || isEarth(grid, below)) pillars[index] = 1;
	}
	return pillars;
}

/** A flow network in flat arrays, so a large base stays quick. */
class Network {
	readonly source: number;
	readonly sink: number;
	readonly level: Int32Array;
	private readonly first: Int32Array;
	private readonly cursor: Int32Array;
	private readonly queue: Int32Array;
	private readonly to: Int32Array;
	private readonly next: Int32Array;
	private readonly room: Float64Array;
	private edges = 0;

	constructor(nodes: number, maxPipes: number) {
		this.source = nodes;
		this.sink = nodes + 1;
		this.level = new Int32Array(nodes + 2);
		this.first = new Int32Array(nodes + 2).fill(-1);
		this.cursor = new Int32Array(nodes + 2);
		this.queue = new Int32Array(nodes + 2);
		this.to = new Int32Array(maxPipes * 2);
		this.next = new Int32Array(maxPipes * 2);
		this.room = new Float64Array(maxPipes * 2);
	}

	/** Each pipe has a twin that gives flow back. The twin of pipe `n` is `n ^ 1`. */
	addPipe(from: number, to: number, limit: number) {
		this.addEdge(from, to, limit);
		this.addEdge(to, from, 0);
	}

	private addEdge(from: number, to: number, limit: number) {
		this.to[this.edges] = to;
		this.room[this.edges] = limit;
		this.next[this.edges] = this.first[from];
		this.first[from] = this.edges++;
	}

	/** Pushes all it can. After it, `level[node] >= 0` marks each node with mass that found no way out. */
	run() {
		while (this.setLevels()) {
			this.cursor.set(this.first);
			this.fillPaths();
		}
	}

	private setLevels(): boolean {
		this.level.fill(-1);
		this.level[this.source] = 0;
		this.queue[0] = this.source;
		let end = 1;
		for (let at = 0; at < end; at++) {
			const node = this.queue[at];
			for (let edge = this.first[node]; edge >= 0; edge = this.next[edge]) {
				const target = this.to[edge];
				if (this.room[edge] <= TINY || this.level[target] >= 0) continue;
				this.level[target] = this.level[node] + 1;
				this.queue[end++] = target;
			}
		}
		return this.level[this.sink] >= 0;
	}

	/** Walks from the source to the sink with its own list, not with recursion, so a long arm cannot overflow the stack. */
	private fillPaths() {
		const path: number[] = [];
		let node = this.source;
		for (;;) {
			if (node === this.sink) {
				node = this.push(path);
				continue;
			}
			const edge = this.openEdge(node);
			if (edge >= 0) {
				path.push(edge);
				node = this.to[edge];
			} else if (node === this.source) {
				return;
			} else {
				this.level[node] = -1;
				node = this.to[path.pop()! ^ 1];
			}
		}
	}

	private openEdge(node: number): number {
		let edge = this.cursor[node];
		while (edge >= 0 && !(this.room[edge] > TINY && this.level[this.to[edge]] === this.level[node] + 1)) edge = this.next[edge];
		this.cursor[node] = edge;
		return edge;
	}

	/** Sends flow along the path, and returns the node before the first pipe that is now full. */
	private push(path: number[]): number {
		const flow = path.reduce((least, edge) => Math.min(least, this.room[edge]), Infinity);
		for (const edge of path) {
			this.room[edge] -= flow;
			this.room[edge ^ 1] += flow;
		}
		const full = path.findIndex((edge) => this.room[edge] <= TINY);
		const node = this.to[path[full] ^ 1];
		path.length = full;
		return node;
	}
}

/** The blocks that fall when every block weighs `scale` times its mass. */
function findOverloaded(grid: Grid, pillars: Uint8Array, stage: Stage, data: GameData, scale: number): number[] {
	const { size, cells } = grid;
	const layer = size * size;
	const nodeOf = new Int32Array(cells.length).fill(-1);
	const loose: number[] = [];
	cells.forEach((cell, index) => {
		if (!isBlock(cell) || pillars[index]) return;
		nodeOf[index] = loose.length;
		loose.push(index);
	});
	if (!loose.length) return [];

	const network = new Network(loose.length, loose.length * 7);
	const support = (index: number) => data.materials[materialOf(cells[index], stage)].sideSupport;

	loose.forEach((index, node) => {
		const own = support(index);
		const joinSide = (other: number) => {
			if (isEarth(grid, other)) network.addPipe(node, network.sink, own);
			else if (isBlock(cells[other])) network.addPipe(node, pillars[other] ? network.sink : nodeOf[other], Math.min(own, support(other)));
		};
		network.addPipe(network.source, node, data.materials[materialOf(cells[index], stage)].mass * scale);
		const column = index % size;
		const row = Math.floor(index / size) % size;
		if (column > 0) joinSide(index - 1);
		if (column < size - 1) joinSide(index + 1);
		if (row > 0) joinSide(index - size);
		if (row < size - 1) joinSide(index + size);
		const below = index - layer;
		const above = index + layer;
		if (below >= 0 && nodeOf[below] >= 0) network.addPipe(node, nodeOf[below], NO_LIMIT);
		if (above < cells.length && nodeOf[above] >= 0) network.addPipe(node, nodeOf[above], Math.min(own, support(above)));
	});
	network.run();
	return loose.filter((_, node) => network.level[node] >= 0);
}

export const findFalling = (grid: Grid, stage: Stage, data: GameData): number[] => findOverloaded(grid, findPillars(grid), stage, data, 1);

export function checkStability(grid: Grid, stage: Stage, data: GameData): StabilityReport {
	const pillars = findPillars(grid);
	const falling = findOverloaded(grid, pillars, stage, data, 1);
	const close = findOverloaded(grid, pillars, stage, data, CLOSE_SCALE);
	const holds = new Uint8Array(grid.cells.length);
	let blocks = 0;
	grid.cells.forEach((cell, index) => {
		if (!isBlock(cell)) return;
		blocks++;
		holds[index] = pillars[index] ? HOLD.pillar : HOLD.safe;
	});
	for (const index of close) holds[index] = HOLD.close;
	for (const index of falling) holds[index] = HOLD.falls;
	return { holds, blocks, falls: falling.length, close: close.filter((index) => holds[index] === HOLD.close).length };
}

/** Takes blocks out, and then everything that falls because of it. */
export function breakBlocks(grid: Grid, broken: number[], stage: Stage, data: GameData): { grid: Grid; fell: number[] } {
	const next = copyGrid(grid);
	const fell: number[] = [];
	for (const index of broken) next.cells[index] = airAt(grid.size, index);
	for (let falling = findFalling(next, stage, data); falling.length; falling = findFalling(next, stage, data)) {
		for (const index of falling) next.cells[index] = airAt(grid.size, index);
		fell.push(...falling);
	}
	return { grid: next, fell };
}

export interface WeakSpot {
	index: number;
	/** How many more blocks fall when this one breaks. */
	falls: number;
}

/** Only the blocks that a zombie on the ground can hit. */
const REACH_LAYERS = 3;
const MAX_CANDIDATES = 260;

/** The single blocks near the ground that take the most with them. */
export function findWeakSpots(grid: Grid, stage: Stage, data: GameData, count = 6): WeakSpot[] {
	const before = findFalling(grid, stage, data).length;
	const candidates = lowestBlocks(grid).filter((index) => isExposed(grid, index));
	const step = Math.max(1, candidates.length / MAX_CANDIDATES);
	const spots: WeakSpot[] = [];
	for (let at = 0; at < candidates.length; at += step) {
		const index = candidates[Math.floor(at)];
		const next = copyGrid(grid);
		next.cells[index] = airAt(grid.size, index);
		const falls = findFalling(next, stage, data).length - before;
		if (falls > 0) spots.push({ index, falls });
	}
	return spots.sort((a, b) => b.falls - a.falls).slice(0, count);
}

/** The lowest block of each column that a zombie on the ground can reach. */
function lowestBlocks(grid: Grid): number[] {
	const layer = grid.size * grid.size;
	const lowest: number[] = [];
	for (let column = 0; column < layer; column++) {
		for (let z = GROUND; z < GROUND + REACH_LAYERS; z++) {
			const index = z * layer + column;
			if (!isBlock(grid.cells[index])) continue;
			lowest.push(index);
			break;
		}
	}
	return lowest;
}

function isExposed(grid: Grid, index: number): boolean {
	const { x, y } = spotOf(grid.size, index);
	if (x === 0 || y === 0 || x === grid.size - 1 || y === grid.size - 1) return true;
	return [index - 1, index + 1, index - grid.size, index + grid.size].some((side) => !isBlock(grid.cells[side]));
}
