// Launch pads: each one is PAD_SIZE × PAD_SIZE cells with its own stock, and ship n loads at pad n.

import { PAD_SIZE } from '../content/machines.ts';
import { cellIdx, cellX, cellY, inPlay } from './grid.ts';
import { tilesOf } from './planet-map.ts';
import { TILE_ROCK } from './tiles.ts';
import type { Game, Machine, Pad, PlanetState } from './game.ts';
import { makeMachine } from './state.ts';
import { markDirty } from './layout.ts';

/** The cells of a pad whose top-left cell is at. */
export function padCells(at: number): number[] {
	const x = cellX(at);
	const y = cellY(at);
	const out: number[] = [];
	for (let dy = 0; dy < PAD_SIZE; dy++) for (let dx = 0; dx < PAD_SIZE; dx++) out.push(cellIdx(x + dx, y + dy));
	return out;
}

/** Puts the cells of a new pad on the grid, and returns the pad. */
export function layPad(cells: (Machine | null)[], at: number): Pad {
	for (const c of padCells(at)) {
		const m = makeMachine('pad', 0);
		m.link = at;
		cells[c] = m;
	}
	return { at, items: [] };
}

/** The pad that cell c is part of. */
export function padAt(p: PlanetState, c: number): Pad | undefined {
	const m = p.cells[c];
	if (!m || m.t !== 'pad') return undefined;
	return p.pads.find((pd) => pd.at === m.link);
}

/** The pad that ship n loads at. Until its own pad is placed, a ship waits at the first one. */
export function shipPad(p: PlanetState, n: number): Pad {
	return p.pads[n] ?? p.pads[0];
}

/** Pads that ships brought and the player has not placed yet. */
export function padsToPlace(p: PlanetState): number {
	return Math.max(0, p.ships.length - p.pads.length);
}

export type PadCheck = { ok: true } | { ok: false; why: string };

/** Can a pad go with its top-left cell at c? */
export function canPlacePad(g: Game, pi: number, c: number): PadCheck {
	const p = g.planets[pi];
	if (!padsToPlace(p)) return { ok: false, why: 'Buy an Extra Ship to get a new pad' };
	const tiles = tilesOf(pi, g.blasted[pi]);
	const x = cellX(c);
	const y = cellY(c);
	for (let dy = 0; dy < PAD_SIZE; dy++) {
		for (let dx = 0; dx < PAD_SIZE; dx++) {
			if (!inPlay(x + dx, y + dy, p, pi)) return { ok: false, why: `Needs ${PAD_SIZE}×${PAD_SIZE} tiles of your land` };
			const n = cellIdx(x + dx, y + dy);
			if (tiles[n] === TILE_ROCK) return { ok: false, why: 'Rock in the way' };
			if (p.cells[n]) return { ok: false, why: 'Space is taken' };
		}
	}
	return { ok: true };
}

export function placePad(g: Game, pi: number, c: number): boolean {
	if (!canPlacePad(g, pi, c).ok) return false;
	const p = g.planets[pi];
	p.pads.push(layPad(p.cells, c));
	markDirty(p);
	return true;
}

/** Takes a pad off the grid, so it can be placed again. The first pad stays. Its stock goes to the first pad. */
export function liftPad(g: Game, pi: number, c: number): boolean {
	const p = g.planets[pi];
	const pad = padAt(p, c);
	if (!pad || pad === p.pads[0]) return false;
	for (const n of padCells(pad.at)) p.cells[n] = null;
	p.pads[0].items.push(...pad.items);
	p.pads = p.pads.filter((pd) => pd !== pad);
	markDirty(p);
	return true;
}

/** Items waiting on all pads of a planet. */
export function padStock(p: PlanetState): number {
	let n = 0;
	for (const pd of p.pads) n += pd.items.length;
	return n;
}
