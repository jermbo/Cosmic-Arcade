/**
 * The computer rival. It sees only what a player would see: its shots, the ripples,
 * the boats it sank, and its own Spyglass and Gull notes. Never the boats themselves.
 *
 *   Easy    shoots at random, and sometimes follows up a hit.
 *   Medium  hunts on a checkerboard, follows every hit along its line, and uses ripples of 0.
 *   Hard    works out what the ripples and Gull counts prove, then shoots where a boat
 *           is most likely, over every way the boats that are left could lie.
 */
import type { Action, GameState, Level, Side } from './game.ts';
import { canAct, targetSea } from './game.ts';
import { CELLS, FLEET, HIT, MISS, N, around, beside, cellsOf, colOf, flareArea, plusArea, rowCells, rowOf, shipCells } from './rules.ts';

/** What the rival knows of a cell. */
const UNK = 0;
const WATER = 1;
const HITK = 2; // hit, boat not sunk yet
const SUNK = 3;
const SHIP = 4; // a boat is here for sure, not shot yet

const isBoat = (v: number) => v === HITK || v === SUNK || v === SHIP;

/** How each level plays. Tune here. */
export const BRAINS: Record<Level, { followUp: number; charmUse: number; slip: number }> = {
	/**
	 * followUp: the chance to shoot next to a hit. charmUse: the chance to use a charm it holds.
	 * slip: the chance that Hard, while hunting, takes a good cell instead of the best one.
	 */
	easy: { followUp: 0.3, charmUse: 0.3, slip: 0 },
	medium: { followUp: 0.8, charmUse: 0.7, slip: 0 },
	hard: { followUp: 1, charmUse: 1, slip: 0.5 },
};

interface View {
	k: number[];
	ripples: number[];
	rows: { row: number; total: number }[];
	/** Lengths of the boats not sunk yet. */
	left: number[];
	gulled: Set<number>;
}

function viewOf(g: GameState, side: Side): View {
	const sea = targetSea(g, side);
	const intel = g.intel[side];
	const k = new Array(CELLS).fill(UNK);
	for (let i = 0; i < CELLS; i++) k[i] = sea.shots[i] === MISS ? WATER : sea.shots[i] === HIT ? HITK : UNK;
	for (const p of sea.fleet) if (sea.sunk.includes(p.id)) for (const i of shipCells(p)) k[i] = SUNK;
	for (const p of intel.peeks) if (k[p.i] === UNK) k[p.i] = p.ship ? SHIP : WATER;
	return {
		k,
		ripples: sea.ripples,
		rows: intel.rows,
		left: FLEET.filter((s) => !sea.sunk.includes(s.id)).map((s) => s.len),
		gulled: new Set(intel.rows.map((r) => r.row)),
	};
}

/**
 * Marks what the clues prove. A clue says "exactly n boat cells among these cells".
 * When the boat cells it already knows reach n, the rest are water. When the unknown
 * cells are all needed, they are all boats. Zero-only looks at ripples of 0 alone.
 */
function deduce(v: View, zeroOnly: boolean, useRows: boolean) {
	const clues: { cells: number[]; n: number }[] = [];
	for (let i = 0; i < CELLS; i++) if (v.ripples[i] >= 0 && (!zeroOnly || v.ripples[i] === 0)) clues.push({ cells: around(i), n: v.ripples[i] });
	if (useRows) for (const r of v.rows) clues.push({ cells: rowCells(r.row), n: r.total });
	let changed = true;
	while (changed) {
		changed = false;
		for (const c of clues) {
			const unknown = c.cells.filter((j) => v.k[j] === UNK);
			if (!unknown.length) continue;
			const need = c.n - c.cells.filter((j) => isBoat(v.k[j])).length;
			if (need === 0) unknown.forEach((j) => (v.k[j] = WATER));
			else if (!zeroOnly && need === unknown.length) unknown.forEach((j) => (v.k[j] = SHIP));
			else continue;
			changed = true;
		}
	}
}

/** For each unknown cell: how many ways the boats that are left could cover it. */
function density(v: View): number[] {
	const d = new Array(CELLS).fill(0);
	for (const len of v.left) {
		for (let at = 0; at < CELLS; at++)
			for (const dir of ['h', 'v'] as const) {
				const cells = cellsOf(len, at, dir);
				if (!cells || cells.some((j) => v.k[j] === WATER || v.k[j] === SUNK)) continue;
				const cover = cells.filter((j) => v.k[j] === HITK || v.k[j] === SHIP).length;
				const w = cover ? 1 + cover * 30 : 1;
				for (const j of cells) if (v.k[j] === UNK) d[j] += w;
			}
	}
	return d;
}

/** Hard's score: density, nudged by each ripple and Gull count that is still open. */
function hardScore(v: View): number[] {
	const d = density(v);
	const lean = (cells: number[], n: number, apply: (j: number, p: number) => void) => {
		const unknown = cells.filter((j) => v.k[j] === UNK);
		if (!unknown.length) return;
		const p = (n - cells.filter((j) => isBoat(v.k[j])).length) / unknown.length;
		for (const j of unknown) apply(j, p);
	};
	for (let i = 0; i < CELLS; i++) if (v.ripples[i] > 0) lean(around(i), v.ripples[i], (j, p) => (d[j] *= 0.45 + 2.6 * p));
	for (const r of v.rows) lean(rowCells(r.row), r.total, (j, p) => (d[j] *= 0.55 + 2.2 * p));
	return d;
}

const pick = <T>(list: T[], rand: () => number) => list[Math.floor(rand() * list.length)];

function best(cells: number[], score: (i: number) => number, rand: () => number) {
	let top = -Infinity;
	let out: number[] = [];
	for (const i of cells) {
		const s = score(i);
		if (s > top + 1e-9) {
			top = s;
			out = [i];
		} else if (Math.abs(s - top) <= 1e-9) out.push(i);
	}
	return pick(out, rand);
}

/** Cells that carry on a line of hits, or else the cells next to a lone hit. */
function followUps(v: View): number[] {
	const hits = v.k.flatMap((x, i) => (x === HITK ? [i] : []));
	const line: number[] = [];
	for (const h of hits) {
		for (const [step, ok] of [
			[1, (a: number, b: number) => rowOf(a) === rowOf(b)],
			[N, () => true],
		] as const) {
			const next = h + step;
			if (next >= CELLS || !ok(h, next) || v.k[next] !== HITK) continue;
			// Walk to each end of the line, and try the cell past it.
			let a = h;
			while (a - step >= 0 && ok(a, a - step) && v.k[a - step] === HITK) a -= step;
			let b = next;
			while (b + step < CELLS && ok(b, b + step) && v.k[b + step] === HITK) b += step;
			if (a - step >= 0 && ok(a, a - step) && v.k[a - step] === UNK) line.push(a - step);
			if (b + step < CELLS && ok(b, b + step) && v.k[b + step] === UNK) line.push(b + step);
		}
	}
	if (line.length) return [...new Set(line)];
	return [...new Set(hits.flatMap((h) => beside(h).filter((j) => v.k[j] === UNK)))];
}

function chooseShot(v: View, level: Level, rand: () => number): number {
	const unknown = v.k.flatMap((x, i) => (x === UNK ? [i] : []));
	const sure = v.k.flatMap((x, i) => (x === SHIP ? [i] : []));
	if (level === 'easy') {
		if (sure.length && rand() < 0.6) return pick(sure, rand);
		const near = followUps(v);
		if (near.length && rand() < BRAINS.easy.followUp) return pick(near, rand);
		return pick(unknown.length ? unknown : sure, rand);
	}
	if (sure.length) return pick(sure, rand);
	if (level === 'medium') {
		const near = followUps(v);
		if (near.length && rand() < BRAINS.medium.followUp) return pick(near, rand);
		const even = unknown.filter((i) => (rowOf(i) + colOf(i)) % 2 === 0);
		return pick(even.length ? even : unknown, rand);
	}
	const score = hardScore(v);
	const hunting = !v.k.some((x) => x === HITK);
	if (hunting && rand() < BRAINS.hard.slip) {
		const top = [...unknown].sort((a, b) => score[b] - score[a]).slice(0, 12);
		return pick(top, rand);
	}
	return best(unknown, (i) => score[i], rand);
}

/**
 * The rival's next action. It may use one free charm (Spyglass or Gull) first;
 * then it shoots, or fires a Flare. Play asks again while it is still the rival's turn.
 */
export function rivalAction(g: GameState, side: Side, usedFree: boolean, rand = Math.random): Action {
	const level = g.level;
	const v = viewOf(g, side);
	if (level === 'medium') deduce(v, true, false);
	if (level === 'hard') deduce(v, false, true);
	const charms = g.charms[side];
	const brain = BRAINS[level];
	const unknown = v.k.flatMap((x, i) => (x === UNK ? [i] : []));
	const smart = level === 'hard';
	const score = smart ? hardScore(v) : new Array(CELLS).fill(1);
	const hunting = !v.k.some((x) => x === HITK || x === SHIP);
	const wants = () => rand() < brain.charmUse;

	if (!usedFree && unknown.length) {
		// Hard aims its Spyglass where the plus sees the most likely boat cells, often
		// right on a lone hit to learn which way the boat runs. The others peek at random.
		if (charms.includes('spyglass') && (smart || hunting) && wants()) {
			const plusScore = (c: number) => plusArea(c).reduce((sum, j) => sum + (v.k[j] === UNK ? score[j] : 0), 0);
			const i = smart ? best([...Array(CELLS).keys()], plusScore, rand) : pick(unknown, rand);
			const a: Action = { kind: 'spyglass', i };
			if (canAct(g, side, a)) return a;
		}
		if (charms.includes('gull') && wants()) {
			const rows = Array.from({ length: N }, (_, r) => r).filter((r) => !v.gulled.has(r) && rowCells(r).some((j) => v.k[j] === UNK));
			if (rows.length) {
				const row = smart ? best(rows, (r) => rowCells(r).reduce((s, j) => s + (v.k[j] === UNK ? score[j] : 0), 0), rand) : pick(rows, rand);
				return { kind: 'gull', row };
			}
		}
	}

	if (charms.includes('flare') && unknown.length && wants()) {
		const areaScore = (c: number) => flareArea(c).reduce((s, j) => s + (v.k[j] === UNK || v.k[j] === SHIP ? score[j] + (v.k[j] === SHIP ? 1000 : 0) : 0), 0);
		const center = smart ? best([...Array(CELLS).keys()], areaScore, rand) : pick(unknown, rand);
		const a: Action = { kind: 'flare', i: center };
		// Hard keeps a Flare for when it helps: no sure boat to shoot and a rich area.
		const worth = !smart || hunting;
		if (worth && canAct(g, side, a)) return a;
	}

	return { kind: 'shoot', i: chooseShot(v, level, rand) };
}

/** For the player's clear-water shading: the cells a ripple of 0 proves empty. */
export function clearWater(g: GameState, side: Side): Set<number> {
	const sea = targetSea(g, side);
	const out = new Set<number>();
	for (let i = 0; i < CELLS; i++) if (sea.ripples[i] === 0) for (const j of around(i)) if (sea.shots[j] === 0) out.add(j);
	return out;
}
