/**
 * The rules of Bobble: a 10×10 harbor, five boats, shots, sonar ripples and charms.
 * Plain data and pure functions, so the tests and the computer rival can use them.
 * A cell is an index 0..99: row * N + column.
 */

export const N = 10;
export const CELLS = N * N;

export type ShipId = 'ferry' | 'trawler' | 'sailboat' | 'tug' | 'dinghy';
export type Dir = 'h' | 'v';

export interface ShipDef {
	id: ShipId;
	name: string;
	len: number;
}

/** The classic fleet, longest first. Add or change a boat here. */
export const FLEET: ShipDef[] = [
	{ id: 'ferry', name: 'Ferry', len: 5 },
	{ id: 'trawler', name: 'Trawler', len: 4 },
	{ id: 'sailboat', name: 'Sailboat', len: 3 },
	{ id: 'tug', name: 'Tug', len: 3 },
	{ id: 'dinghy', name: 'Dinghy', len: 2 },
];

export const shipDef = (id: ShipId) => FLEET.find((s) => s.id === id)!;

/** One boat on the harbor: its first cell (top or left) and its direction. */
export interface Placed {
	id: ShipId;
	at: number;
	dir: Dir;
}

export const rowOf = (i: number) => Math.floor(i / N);
export const colOf = (i: number) => i % N;
const ROWS = 'ABCDEFGHIJ';
export const cellName = (i: number) => `${ROWS[rowOf(i)]}${colOf(i) + 1}`;
export const rowName = (r: number) => ROWS[r];

/** The cells a boat covers, or null when it runs off the harbor. */
export function cellsOf(len: number, at: number, dir: Dir): number[] | null {
	if (at < 0 || at >= CELLS) return null;
	const r = rowOf(at);
	const c = colOf(at);
	if (dir === 'h' ? c + len > N : r + len > N) return null;
	return Array.from({ length: len }, (_, k) => (dir === 'h' ? at + k : at + k * N));
}

export const shipCells = (p: Placed) => cellsOf(shipDef(p.id).len, p.at, p.dir) ?? [];

/** Which boat is in each cell, or null. */
export function occupancy(fleet: Placed[]): (ShipId | null)[] {
	const out: (ShipId | null)[] = new Array(CELLS).fill(null);
	for (const p of fleet) for (const i of shipCells(p)) out[i] = p.id;
	return out;
}

/** True when a boat fits on the harbor and does not overlap the others. Boats may touch. */
export function canPlace(fleet: Placed[], p: Placed): boolean {
	const cells = cellsOf(shipDef(p.id).len, p.at, p.dir);
	if (!cells) return false;
	const occ = occupancy(fleet.filter((o) => o.id !== p.id));
	return cells.every((i) => occ[i] === null);
}

export const isComplete = (fleet: Placed[]) => FLEET.every((s) => fleet.some((p) => p.id === s.id));

/** A random free spot for one boat, or null when there is none. */
export function randomSpot(fleet: Placed[], id: ShipId, rand = Math.random): Placed | null {
	const options: Placed[] = [];
	for (let at = 0; at < CELLS; at++) for (const dir of ['h', 'v'] as Dir[]) if (canPlace(fleet, { id, at, dir })) options.push({ id, at, dir });
	return options.length ? options[Math.floor(rand() * options.length)] : null;
}

/** A whole fleet at random. */
export function randomFleet(rand = Math.random): Placed[] {
	for (;;) {
		const fleet: Placed[] = [];
		for (const s of FLEET) {
			const spot = randomSpot(fleet, s.id, rand);
			if (!spot) break;
			fleet.push(spot);
		}
		if (fleet.length === FLEET.length) return fleet;
	}
}

/** The up to 8 cells around a cell. */
export function around(i: number): number[] {
	const r = rowOf(i);
	const c = colOf(i);
	const out: number[] = [];
	for (let dr = -1; dr <= 1; dr++)
		for (let dc = -1; dc <= 1; dc++) {
			if (!dr && !dc) continue;
			const rr = r + dr;
			const cc = c + dc;
			if (rr >= 0 && rr < N && cc >= 0 && cc < N) out.push(rr * N + cc);
		}
	return out;
}

/** The four cells next to a cell (not on a slant). */
export function beside(i: number): number[] {
	const r = rowOf(i);
	const c = colOf(i);
	const out: number[] = [];
	if (r > 0) out.push(i - N);
	if (r < N - 1) out.push(i + N);
	if (c > 0) out.push(i - 1);
	if (c < N - 1) out.push(i + 1);
	return out;
}

/** The plus a Spyglass sees: the cell and the 4 next to it, cut at the edges. */
export const plusArea = (i: number) => [i, ...beside(i)].sort((a, b) => a - b);

/** The 3×3 area of a Flare, cut at the edges. */
export const flareArea = (i: number) => [i, ...around(i)].sort((a, b) => a - b);

export const rowCells = (r: number) => Array.from({ length: N }, (_, c) => r * N + c);

// ---------------------------------------------------------------- shots

export const UNKNOWN = 0;
export const MISS = 1;
export const HIT = 2;

/** One side's harbor: its boats and the shots that landed on it. */
export interface Sea {
	fleet: Placed[];
	/** UNKNOWN, MISS or HIT for each cell. */
	shots: number[];
	/** The ripple of each miss: boat cells in the 8 cells around it. -1 where there is no miss. */
	ripples: number[];
	/** The boats that sank, in order. */
	sunk: ShipId[];
}

export const newSea = (fleet: Placed[]): Sea => ({ fleet, shots: new Array(CELLS).fill(UNKNOWN), ripples: new Array(CELLS).fill(-1), sunk: [] });

/** The sonar ripple of a cell: how many boat cells are in the 8 cells around it. */
export function rippleAt(fleet: Placed[], i: number): number {
	const occ = occupancy(fleet);
	return around(i).filter((j) => occ[j] !== null).length;
}

/** How many boat cells are in a row (the Gull). */
export function rowTotal(fleet: Placed[], r: number): number {
	const occ = occupancy(fleet);
	return rowCells(r).filter((i) => occ[i] !== null).length;
}

export interface ShotResult {
	i: number;
	hit: boolean;
	/** The boat that was hit, if any. */
	ship: ShipId | null;
	/** The boat this shot sank, if any. */
	sunk: ShipId | null;
	/** The ripple on a miss, else -1. */
	ripple: number;
}

/** Fires at one cell. A cell that was already shot gives null. */
export function fire(sea: Sea, i: number): { sea: Sea; result: ShotResult } | null {
	if (sea.shots[i] !== UNKNOWN) return null;
	const occ = occupancy(sea.fleet);
	const ship = occ[i];
	const shots = [...sea.shots];
	const ripples = [...sea.ripples];
	let sunk: ShipId | null = null;
	let sunkList = sea.sunk;
	if (ship) {
		shots[i] = HIT;
		const boat = sea.fleet.find((p) => p.id === ship)!;
		if (shipCells(boat).every((j) => shots[j] === HIT)) {
			sunk = ship;
			sunkList = [...sea.sunk, ship];
		}
	} else {
		shots[i] = MISS;
		ripples[i] = rippleAt(sea.fleet, i);
	}
	return { sea: { ...sea, shots, ripples, sunk: sunkList }, result: { i, hit: !!ship, ship, sunk, ripple: ship ? -1 : ripples[i] } };
}

export const allSunk = (sea: Sea) => sea.sunk.length === sea.fleet.length;

// ---------------------------------------------------------------- charms

export type CharmId = 'flare' | 'spyglass' | 'gull';

export interface CharmDef {
	id: CharmId;
	name: string;
	blurb: string;
	/** True when using it ends the turn. */
	usesTurn: boolean;
}

export const CHARMS: CharmDef[] = [
	{ id: 'flare', name: 'Flare', blurb: 'Shoots a 3×3 area. Ends your turn.', usesTurn: true },
	{ id: 'spyglass', name: 'Spyglass', blurb: 'Sees a cell and the 4 beside it. Keeps your turn.', usesTurn: false },
	{ id: 'gull', name: 'Gull', blurb: 'Counts the boat cells in one row. Keeps your turn.', usesTurn: false },
];

export const charmDef = (id: CharmId) => CHARMS.find((c) => c.id === id)!;

export const randomCharm = (rand = Math.random): CharmId => CHARMS[Math.floor(rand() * CHARMS.length)].id;

/** What one side has learned about the other harbor beyond its shots. */
export interface Intel {
	/** Spyglass peeks: is there a boat in this cell? */
	peeks: { i: number; ship: boolean }[];
	/** Gull counts: boat cells in this row (all of them, hit or not). */
	rows: { row: number; total: number }[];
}

export const emptyIntel = (): Intel => ({ peeks: [], rows: [] });
