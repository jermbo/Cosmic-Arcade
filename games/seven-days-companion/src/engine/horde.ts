// Horde night: break blocks, see what falls next, and what it costs to repair.
import type { GameData } from '../config/blocks.ts';
import { isBlock, materialOf } from './cell.ts';
import type { Stage } from './cell.ts';
import type { Grid } from './grid.ts';
import { blocksAround, findRoutes } from './routes.ts';
import type { RouteReport, Side } from './routes.ts';
import { breakBlocks } from './stability.ts';

export interface Hit {
	broken: number;
	/** What fell because of it. */
	fell: number[];
	/** Hit points of the broken block. 0 for a fitting. */
	hitPoints: number;
	why: 'in-the-way' | 'near-the-landing' | 'no-way-up';
}

export type HordeEnd = 'player-falls' | 'nothing-in-the-way' | 'still-stands';

export interface HordeReport {
	hits: Hit[];
	end: HordeEnd;
}

export const MAX_HITS = 15;

/** Breaks one block at a time, the one that the zombies are most likely to hit next. */
export function runHorde(grid: Grid, stage: Stage, data: GameData, spot: number, sides: Side[]): HordeReport {
	const hits: Hit[] = [];
	const floor = findRoutes(grid, stage, data, spot, sides)?.goal ?? spot;
	let current = grid;
	while (hits.length < MAX_HITS) {
		const report = findRoutes(current, stage, data, floor, sides);
		const target = report && nextTarget(current, report, data);
		if (!target) return { hits, end: 'nothing-in-the-way' };
		const cell = current.cells[target.index];
		const { grid: next, fell } = breakBlocks(current, [target.index], stage, data);
		hits.push({ broken: target.index, fell, hitPoints: isBlock(cell) ? data.materials[materialOf(cell, stage)].hitPoints : 0, why: target.why });
		if (lostFloor(grid, floor, [target.index, ...fell])) return { hits, end: 'player-falls' };
		current = next;
	}
	return { hits, end: 'still-stands' };
}

function nextTarget(grid: Grid, report: RouteReport, data: GameData): { index: number; why: Hit['why'] } | null {
	const main = report.routes[0];
	if (main.breaks.length) return { index: main.breaks[0], why: 'in-the-way' };
	if (report.attacks.length) return { index: report.attacks[0], why: 'no-way-up' };
	const badFall = report.falls.find((fall) => fall.drop >= data.rageFall && fall.nearBlock >= 0);
	if (badFall) return { index: blocksAround(grid, badFall.to, 2)[0], why: 'near-the-landing' };
	return null;
}

const lostFloor = (grid: Grid, feet: number, gone: number[]): boolean => gone.includes(feet - grid.size * grid.size);
