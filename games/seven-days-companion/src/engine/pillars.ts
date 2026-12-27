// "Add pillars for me": finds places for pillars until nothing falls.
import type { GameData } from '../config/blocks.ts';
import { block, isBlock, isFitting } from './cell.ts';
import type { Stage } from './cell.ts';
import { airAt, copyGrid, isEarth } from './grid.ts';
import type { Grid } from './grid.ts';
import { findFalling } from './stability.ts';

export interface PillarResult {
	grid: Grid;
	pillars: number;
	/** The blocks that still fall. */
	left: number;
}

const MAX_PILLARS = 80;
/** A pillar that helps nothing is taken out again. After this many in a row, it stops. */
const MAX_MISSES = 8;

/** `keepFree` are cells that must stay open, like the way that zombies walk. */
export function addPillars(grid: Grid, material: number, stage: Stage, data: GameData, keepFree: ReadonlySet<number> = new Set()): PillarResult {
	const added: number[][] = [];
	const noUse = new Set<number>();
	let current = grid;
	let falling = findFalling(current, stage, data);
	let misses = 0;

	while (falling.length && added.length < MAX_PILLARS && misses < MAX_MISSES) {
		const column = bestColumn(current, falling, noUse, reachOf(material, data), keepFree);
		if (column === null) break;
		const cells = pillarCells(current, falling, column, keepFree)!;
		const next = withPillar(current, cells, material);
		const left = findFalling(next, stage, data);
		if (left.length < falling.length) {
			added.push(cells);
			current = next;
			falling = left;
			misses = 0;
		} else {
			noUse.add(column);
			misses++;
		}
	}
	return falling.length ? { grid: current, pillars: added.length, left: falling.length } : dropExtra(current, added, stage, data);
}

/** Half of the longest arm: far enough to need few pillars, near enough to carry walls and a roof too. */
function reachOf(material: number, data: GameData): number {
	const { sideSupport, mass } = data.materials[material];
	return Math.max(1, Math.min(6, Math.floor(sideSupport / mass / 2)));
}

/** The column with the most falling blocks within reach. When some are equal, the one nearest to the middle of them. */
function bestColumn(grid: Grid, falling: number[], noUse: Set<number>, reach: number, keepFree: ReadonlySet<number>): number | null {
	const { size } = grid;
	const layer = size * size;
	const load = new Uint16Array(layer);
	let middleX = 0;
	let middleY = 0;
	for (const index of falling) {
		load[index % layer]++;
		middleX += index % size;
		middleY += Math.floor((index % layer) / size);
	}
	middleX /= falling.length;
	middleY /= falling.length;

	let best: { column: number; score: number } | null = null;
	for (let column = 0; column < layer; column++) {
		if (!load[column] || noUse.has(column) || !pillarCells(grid, falling, column, keepFree)) continue;
		const x = column % size;
		const y = Math.floor(column / size);
		const score = loadWithin(load, size, x, y, reach) - Math.hypot(x - middleX, y - middleY) / 1000;
		if (!best || score > best.score) best = { column, score };
	}
	return best?.column ?? null;
}

function loadWithin(load: Uint16Array, size: number, x: number, y: number, reach: number): number {
	let sum = 0;
	for (let row = Math.max(0, y - reach); row <= Math.min(size - 1, y + reach); row++) {
		const width = reach - Math.abs(row - y);
		for (let column = Math.max(0, x - width); column <= Math.min(size - 1, x + width); column++) sum += load[row * size + column];
	}
	return sum;
}

/** The empty cells under the lowest falling block of a column. Null when something is in the way. */
function pillarCells(grid: Grid, falling: number[], column: number, keepFree: ReadonlySet<number>): number[] | null {
	const layer = grid.size * grid.size;
	const top = falling.find((index) => index % layer === column);
	if (top === undefined) return null;
	const cells: number[] = [];
	for (let index = top - layer; index >= 0 && !isEarth(grid, index); index -= layer) {
		if (isFitting(grid.cells[index]) || keepFree.has(index)) return null;
		if (!isBlock(grid.cells[index])) cells.push(index);
	}
	return cells.length ? cells : null;
}

function withPillar(grid: Grid, cells: number[], material: number): Grid {
	const next = copyGrid(grid);
	for (const index of cells) next.cells[index] = block(material);
	return next;
}

/** Takes out each pillar that the later ones made useless. */
function dropExtra(grid: Grid, added: number[][], stage: Stage, data: GameData): PillarResult {
	let current = grid;
	let pillars = added.length;
	for (const cells of added.length > 1 ? added : []) {
		const next = copyGrid(current);
		for (const index of cells) next.cells[index] = airAt(grid.size, index);
		if (findFalling(next, stage, data).length) continue;
		current = next;
		pillars--;
	}
	return { grid: current, pillars, left: 0 };
}
