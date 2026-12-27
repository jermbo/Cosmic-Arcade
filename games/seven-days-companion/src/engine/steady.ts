// Adds pillars until the finished base stands, and every step of its build guide too.
import type { GameData } from '../config/blocks.ts';
import { isFitting } from './cell.ts';
import { copyGrid } from './grid.ts';
import type { Grid } from './grid.ts';
import { gridAfter, planGuide } from './guide.ts';
import { addPillars } from './pillars.ts';

const MAX_TURNS = 8;

export interface SteadyOptions {
	material: number;
	data: GameData;
	/** Cells where no pillar may go. */
	keepFree?: ReadonlySet<number>;
	/** What stands already when the build starts. */
	before?: Grid | null;
}

export function makeSteady(grid: Grid, { material, data, keepFree, before = null }: SteadyOptions): Grid {
	let current = addPillars(grid, material, 'first', data, keepFree).grid;
	for (let turn = 0; turn < MAX_TURNS; turn++) {
		const { steps } = planGuide(current, data, Infinity, before);
		const bad = steps.findIndex((step) => step.falls > 0);
		if (bad < 0) return current;
		const partial = gridAfter(current, steps, bad + 1, before);
		const helped = addPillars(partial, material, 'first', data, keepFree).grid;
		const next = copyGrid(current);
		helped.cells.forEach((cell, index) => {
			if (cell !== partial.cells[index] && !next.cells[index] && !isFitting(next.cells[index])) next.cells[index] = cell;
		});
		current = next;
	}
	return current;
}
