// A grid as short text, for saving. Equal cells in a row become one number and a count.
import { FITTINGS, SHAPES } from '../config/blocks.ts';
import { EMPTY, isKnownCell, isThing } from './cell.ts';
import { GROUND, newGrid, OLD_PLOT_SIZES, PLOT_SIZES } from './grid.ts';
import type { Grid } from './grid.ts';

/** Version 1 has the smaller plots of before version 0.4.0. */
const CODE_VERSION = '2';
const SIZES: Record<string, readonly number[]> = { 1: OLD_PLOT_SIZES, 2: PLOT_SIZES };
const MATERIAL_COUNT = 4;
const COUNTS = { materials: MATERIAL_COUNT, shapes: SHAPES.length, fittings: FITTINGS.length };

export function writeCode(grid: Grid): string {
	const runs: string[] = [];
	const { cells } = grid;
	for (let start = 0; start < cells.length; ) {
		let end = start + 1;
		while (end < cells.length && cells[end] === cells[start]) end++;
		const count = end - start;
		runs.push(cells[start].toString(36) + (count > 1 ? `-${count.toString(36)}` : ''));
		start = end;
	}
	return `${CODE_VERSION}.${grid.size}.${runs.join('_')}`;
}

/** Null when any part of the code is wrong. A plot of version 1 comes back in its old size. */
export function readCode(code: string): Grid | null {
	const match = /^([12])\.(\d{2})\.([0-9a-z_-]+)$/.exec(code);
	const size = Number(match?.[2]);
	if (!match || !SIZES[match[1]].some((known) => known === size)) return null;
	const grid = newGrid(size);
	const groundCells = GROUND * size * size;
	let at = 0;
	for (const run of match[3].split('_')) {
		const parts = /^([0-9a-z]{1,5})(?:-([0-9a-z]{1,4}))?$/.exec(run);
		if (!parts) return null;
		const cell = parseInt(parts[1], 36);
		const count = parts[2] ? parseInt(parts[2], 36) : 1;
		if (count < 1 || at + count > grid.cells.length || !isKnownCell(cell, COUNTS)) return null;
		// A hole only means something in the earth.
		if (cell !== EMPTY && !isThing(cell) && at + count > groundCells) return null;
		grid.cells.fill(cell, at, at + count);
		at += count;
	}
	return at === grid.cells.length ? grid : null;
}
