// An example game for `?debug`: money, a few finished factory lines, and parts, so a new player can see how the pieces fit.

import type { MachineType } from '../content/machines.ts';
import type { PartId } from '../content/parts.ts';
import { PLANETS } from '../content/planets.ts';
import { DX, DY } from './direction.ts';
import type { Dir } from './direction.ts';
import { setRecipe } from './assembler.ts';
import { place } from './build.ts';
import type { Game } from './game.ts';
import { PLOT_RADIUS, PLOTS, cellIdx, cellX, cellY, inPlay, plotIdx } from './grid.ts';
import { padCells } from './pads.ts';
import { tilesOf } from './planet-map.ts';
import { newGame } from './state.ts';
import { TILE_GROUND, TILE_ORE, TILE_ROCK } from './tiles.ts';

/** One finished line: a source on the map, then belts to the pad, with machines on the belts. */
interface Line {
	/** What it starts with: a drill on ore, or a grinder bot on a rock. */
	from: 'ore' | 'rock';
	/** The machines in order. An assembler names the part it makes. */
	chain: (MachineType | { assembler: PartId })[];
}

/** Lines of each planet, by planet index. */
const LINES: Record<number, Line[]> = {
	// Cinder: a money line, a brick line, and a plate line.
	0: [
		{ from: 'ore', chain: ['smelter'] },
		{ from: 'rock', chain: [{ assembler: 'brick' }] },
		{ from: 'ore', chain: ['smelter', { assembler: 'plate' }] },
	],
	// Glacia: a crusher doubles the dust, so the smelter makes twice the bars.
	1: [{ from: 'ore', chain: ['crusher', 'smelter'] }],
};

/** How far a source may be from the pad, in tiles. */
const REACH = 9;
/** Level of the machines, so the lines move fast enough to watch. */
const LEVEL = { source: 3, machine: 2 };

export function exampleGame(): Game {
	const g = newGame();
	g.credits = 5e6;
	g.runEarned = 5e4;
	g.stats.flights = 25;
	g.tutorial = 99;
	g.unlocks = ['smelter', 'ships', 'research', 'crew'];
	g.parts = { brick: 8, plate: 6 };
	g.planets[1].unlocked = true;
	for (const [pi, lines] of Object.entries(LINES)) {
		const i = Number(pi);
		openLand(g, i);
		for (const line of lines) buildLine(g, i, line);
	}
	return g;
}

/** Owns the plot of the pad and the ones around it, so there is room for the lines. */
function openLand(g: Game, pi: number) {
	const p = g.planets[pi];
	for (let y = PLOT_RADIUS - 1; y <= PLOT_RADIUS + 1; y++) {
		for (let x = PLOT_RADIUS - 1; x <= PLOT_RADIUS + 1; x++) if (!p.plots.includes(plotIdx(x, y))) p.plots.push(plotIdx(x, y));
	}
}

/** Direction from cell a to the cell next to it, b. */
function dirTo(a: number, b: number): Dir {
	const dx = cellX(b) - cellX(a);
	const dy = cellY(b) - cellY(a);
	return (dx > 0 ? 0 : dy > 0 ? 1 : dx < 0 ? 2 : 3) as Dir;
}

/** The cell next to c in direction d, or -1 when it is off the map. */
function step(c: number, d: number): number {
	const x = cellX(c) + DX[d];
	const y = cellY(c) + DY[d];
	return x >= 0 && y >= 0 && x < PLOTS * 6 && y < PLOTS * 6 ? cellIdx(x, y) : -1;
}

/** The shortest belt route from a source to a cell beside the pad, over free ground. Null when there is none. */
function route(g: Game, pi: number, source: number): number[] | null {
	const p = g.planets[pi];
	const tiles = tilesOf(pi, g.blasted[pi]);
	const pad = new Set(p.pads.flatMap((pd) => padCells(pd.at)));
	const free = (c: number) => c >= 0 && inPlay(cellX(c), cellY(c), p, pi) && tiles[c] === TILE_GROUND && !p.cells[c] && !pad.has(c);
	const beside = (c: number) => [0, 1, 2, 3].some((d) => pad.has(step(c, d)));
	const parent = new Map<number, number>();
	const queue: number[] = [];
	for (let d = 0; d < 4; d++) {
		const n = step(source, d);
		if (free(n)) {
			parent.set(n, -1);
			queue.push(n);
		}
	}
	for (let head = 0; head < queue.length; head++) {
		const c = queue[head];
		if (beside(c)) {
			const path = [c];
			for (let at = parent.get(c)!; at !== -1; at = parent.get(at)!) path.unshift(at);
			return path;
		}
		for (let d = 0; d < 4; d++) {
			const n = step(c, d);
			if (free(n) && !parent.has(n)) {
				parent.set(n, c);
				queue.push(n);
			}
		}
	}
	return null;
}

/** Builds one line, from the source that is nearest to the pad and has a long enough route. */
function buildLine(g: Game, pi: number, line: Line): boolean {
	const p = g.planets[pi];
	const tiles = tilesOf(pi, g.blasted[pi]);
	const [px, py] = PLANETS[pi].pad;
	const want = line.from === 'ore' ? TILE_ORE : TILE_ROCK;
	const sources: number[] = [];
	for (let c = 0; c < tiles.length; c++) {
		if (tiles[c] !== want || p.cells[c] || !inPlay(cellX(c), cellY(c), p, pi)) continue;
		if (Math.max(Math.abs(cellX(c) - px), Math.abs(cellY(c) - py)) <= REACH) sources.push(c);
	}
	const near = (c: number) => Math.abs(cellX(c) - px) + Math.abs(cellY(c) - py);
	sources.sort((a, b) => near(a) - near(b));
	for (const source of sources) {
		const path = route(g, pi, source);
		if (!path || path.length < line.chain.length + 2) continue;
		lay(g, pi, source, path, line);
		return true;
	}
	return false;
}

function lay(g: Game, pi: number, source: number, path: number[], line: Line) {
	const p = g.planets[pi];
	const pad = new Set(p.pads.flatMap((pd) => padCells(pd.at)));
	const dirs = path.map((c, n) => (n < path.length - 1 ? dirTo(c, path[n + 1]) : ([0, 1, 2, 3] as Dir[]).find((d) => pad.has(step(c, d)))!));
	place(g, pi, cellX(source), cellY(source), line.from === 'ore' ? 'drill' : 'grinder', dirTo(source, path[0]));
	path.forEach((c, n) => place(g, pi, cellX(c), cellY(c), 'belt', dirs[n]));
	// Spread the machines along the belt, never on the first or last tile, so the belts show.
	let at = 0;
	line.chain.forEach((link, n) => {
		at = Math.max(at + 1, Math.floor(((n + 1) * path.length) / (line.chain.length + 1)));
		const c = path[Math.min(at, path.length - 2)];
		const type = typeof link === 'string' ? link : 'assembler';
		place(g, pi, cellX(c), cellY(c), type, dirs[path.indexOf(c)]);
		if (typeof link !== 'string') setRecipe(g, pi, c, link.assembler);
		const m = p.cells[c];
		if (m) m.lv = LEVEL.machine;
	});
	const first = p.cells[source];
	if (first) first.lv = LEVEL.source;
}
