// The heavy jobs. They run in a worker, so a large base never freezes the screen.
import type { GameData } from '../config/blocks.ts';
import type { Stage } from '../engine/cell.ts';
import { costOf } from '../engine/cost.ts';
import type { Cost } from '../engine/cost.ts';
import type { Grid, Spot } from '../engine/grid.ts';
import { planGuide } from '../engine/guide.ts';
import type { Guide } from '../engine/guide.ts';
import { runHorde } from '../engine/horde.ts';
import type { HordeReport } from '../engine/horde.ts';
import { makeIdea } from '../engine/ideas.ts';
import type { Idea, IdeaOptions } from '../engine/ideas.ts';
import { cellsOfWay, isProblem, planPath, putPath } from '../engine/path.ts';
import type { PathStyle } from '../engine/path.ts';
import { addPillars } from '../engine/pillars.ts';
import type { PillarResult } from '../engine/pillars.ts';
import { findRoutes } from '../engine/routes.ts';
import type { RouteReport, Side } from '../engine/routes.ts';
import { buildSample } from '../engine/samples.ts';
import type { SampleDay } from '../engine/samples.ts';
import { reportSpot } from '../engine/spots.ts';
import type { SpotReport } from '../engine/spots.ts';
import { breakBlocks, checkStability, findFalling } from '../engine/stability.ts';
import type { StabilityReport } from '../engine/stability.ts';
import { findSupports } from '../engine/supports.ts';
import type { Support } from '../engine/supports.ts';

export interface Summary {
	cost: Cost;
	falls: number;
	close: number;
	route: { steps: number; breaks: number; arrives: boolean; drop: number; spare: number | null } | null;
}

export const jobs = {
	check: (grid: Grid, stage: Stage, data: GameData): StabilityReport => checkStability(grid, stage, data),
	/** How many blocks fall in the other build, the one that is not on the screen. */
	fallsInOther: (grid: Grid, stage: Stage, data: GameData): number => findFalling(grid, stage, data).length,
	supports: (grid: Grid, stage: Stage, data: GameData): Support[] => findSupports(grid, stage, data),
	/** `way` are the places that zombies walk now. No pillar goes there. */
	pillars: (grid: Grid, material: number, stage: Stage, data: GameData, way: number[]): PillarResult => addPillars(grid, material, stage, data, cellsOfWay(grid.size, way)),
	/** Builds a path, and the pillars that it needs. */
	path(grid: Grid, points: Spot[], style: PathStyle, stage: Stage, data: GameData, way: number[]): PillarResult | null {
		const plan = planPath(grid, points, style);
		if (isProblem(plan)) return null;
		return addPillars(putPath(grid, plan), style.material, stage, data, new Set([...plan.free, ...cellsOfWay(grid.size, way)]));
	},
	spots(grid: Grid, stage: Stage, data: GameData, spots: number[], sides: Side[]): (SpotReport | null)[] {
		const supports = findSupports(grid, stage, data);
		return spots.map((spot) => reportSpot(grid, stage, data, spot, sides, supports));
	},
	sample: (id: string, data: GameData): SampleDay[] => buildSample(id, data),
	guide: (grid: Grid, data: GameData, tripSize: number, before: Grid | null): Guide => planGuide(grid, data, tripSize, before),
	routes: (grid: Grid, stage: Stage, data: GameData, spot: number, sides: Side[]): RouteReport | null => findRoutes(grid, stage, data, spot, sides),
	/** The same search on a changed base, for "what if". It has its own name, so it never replaces the real one. */
	whatIf: (grid: Grid, stage: Stage, data: GameData, spot: number, sides: Side[]): RouteReport | null => findRoutes(grid, stage, data, spot, sides),
	horde: (grid: Grid, stage: Stage, data: GameData, spot: number, sides: Side[]): HordeReport => runHorde(grid, stage, data, spot, sides),
	breakBlocks: (grid: Grid, broken: number[], stage: Stage, data: GameData): { grid: Grid; fell: number[] } => breakBlocks(grid, broken, stage, data),
	idea: (options: IdeaOptions, data: GameData): Idea => makeIdea(options, data),
	summary(grid: Grid, data: GameData, spot: number | null, sides: Side[]): Summary {
		const { falls, close } = checkStability(grid, 'last', data);
		const report = spot === null ? null : findRoutes(grid, 'last', data, spot, sides);
		const main = report?.routes[0];
		return {
			cost: costOf(grid.cells, data),
			falls,
			close,
			route: main ? { steps: main.cells.length - 1, breaks: main.breaks.length, arrives: main.arrives, drop: report.falls[0]?.drop ?? 0, spare: report.shortcut?.spare ?? null } : null,
		};
	},
};

export type Jobs = typeof jobs;
export type JobName = keyof Jobs;
export interface Request {
	id: number;
	name: JobName;
	input: unknown[];
}
export interface Answer {
	id: number;
	result?: unknown;
	problem?: string;
}
