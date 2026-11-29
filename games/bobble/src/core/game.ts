/** One game in progress, as plain data, and the actions that change it. Saved as it is. */
import type { CharmId, Intel, Placed, Sea, ShotResult } from './rules.ts';
import { UNKNOWN, allSunk, charmDef, emptyIntel, fire, flareArea, newSea, occupancy, randomCharm, rowTotal } from './rules.ts';

export type Level = 'easy' | 'medium' | 'hard';
export const LEVELS: Level[] = ['easy', 'medium', 'hard'];

export type Side = 'you' | 'rival';
export const other = (s: Side): Side => (s === 'you' ? 'rival' : 'you');

export interface GameState {
	level: Level;
	/** Each side's own harbor. The rival shoots at seas.you. */
	seas: Record<Side, Sea>;
	/** Whose turn it is. Null when the game is over. */
	turn: Side | null;
	winner: Side | null;
	/** Charms each side holds. */
	charms: Record<Side, CharmId[]>;
	/** What each side has learned about the other harbor (Spyglass, Gull). */
	intel: Record<Side, Intel>;
	/** Turns each side has spent shooting (a Flare is one turn). */
	shots: Record<Side, number>;
	/** Cells each side has fired at (a Flare counts each cell). */
	fired: Record<Side, number>;
	hits: Record<Side, number>;
}

export function newGame(level: Level, mine: Placed[], theirs: Placed[]): GameState {
	return {
		level,
		seas: { you: newSea(mine), rival: newSea(theirs) },
		turn: 'you',
		winner: null,
		charms: { you: [], rival: [] },
		intel: { you: emptyIntel(), rival: emptyIntel() },
		shots: { you: 0, rival: 0 },
		fired: { you: 0, rival: 0 },
		hits: { you: 0, rival: 0 },
	};
}

export type Action = { kind: 'shoot'; i: number } | { kind: 'flare'; i: number } | { kind: 'spyglass'; i: number } | { kind: 'gull'; row: number };

export interface ActionResult {
	game: GameState;
	/** Every cell this action fired at, in order. */
	shots: ShotResult[];
	/** Charms found by sinking boats. */
	found: CharmId[];
	peek?: { i: number; ship: boolean };
	row?: { row: number; total: number };
	endsTurn: boolean;
}

/** The harbor a side shoots at. */
export const targetSea = (g: GameState, side: Side) => g.seas[other(side)];

/** True when the action is allowed for this side now. */
export function canAct(g: GameState, side: Side, a: Action): boolean {
	if (g.turn !== side) return false;
	const sea = targetSea(g, side);
	const intel = g.intel[side];
	switch (a.kind) {
		case 'shoot':
			return sea.shots[a.i] === UNKNOWN;
		case 'flare':
			return g.charms[side].includes('flare') && flareArea(a.i).some((j) => sea.shots[j] === UNKNOWN);
		case 'spyglass':
			return g.charms[side].includes('spyglass') && sea.shots[a.i] === UNKNOWN && !intel.peeks.some((p) => p.i === a.i);
		case 'gull':
			return g.charms[side].includes('gull') && !intel.rows.some((r) => r.row === a.row);
	}
}

const dropOne = (list: CharmId[], id: CharmId) => {
	const k = list.indexOf(id);
	return k < 0 ? list : [...list.slice(0, k), ...list.slice(k + 1)];
};

/** Does one action. Null when it is not allowed. */
export function act(g: GameState, side: Side, a: Action, rand = Math.random): ActionResult | null {
	if (!canAct(g, side, a)) return null;
	const foe = other(side);
	let sea = g.seas[foe];
	let charms = g.charms[side];
	let intel = g.intel[side];
	const shots: ShotResult[] = [];
	const found: CharmId[] = [];
	let peek: ActionResult['peek'];
	let row: ActionResult['row'];

	const shootAt = (i: number) => {
		const r = fire(sea, i);
		if (!r) return;
		sea = r.sea;
		shots.push(r.result);
		if (r.result.sunk) found.push(randomCharm(rand));
	};

	if (a.kind === 'shoot') shootAt(a.i);
	else if (a.kind === 'flare') {
		charms = dropOne(charms, 'flare');
		for (const j of flareArea(a.i)) shootAt(j);
	} else if (a.kind === 'spyglass') {
		charms = dropOne(charms, 'spyglass');
		peek = { i: a.i, ship: occupancy(sea.fleet)[a.i] !== null };
		intel = { ...intel, peeks: [...intel.peeks, peek] };
	} else {
		charms = dropOne(charms, 'gull');
		row = { row: a.row, total: rowTotal(sea.fleet, a.row) };
		intel = { ...intel, rows: [...intel.rows, row] };
	}

	const usesTurn = a.kind === 'shoot' || charmDef(a.kind).usesTurn;
	const won = allSunk(sea);
	const turn: Side | null = won ? null : usesTurn ? foe : side;
	const hitCount = shots.filter((s) => s.hit).length;
	const game: GameState = {
		...g,
		seas: { ...g.seas, [foe]: sea },
		charms: { ...g.charms, [side]: [...charms, ...found] },
		intel: { ...g.intel, [side]: intel },
		turn,
		winner: won ? side : null,
		shots: { ...g.shots, [side]: g.shots[side] + (usesTurn ? 1 : 0) },
		fired: { ...g.fired, [side]: g.fired[side] + shots.length },
		hits: { ...g.hits, [side]: g.hits[side] + hitCount },
	};
	return { game, shots, found, peek, row, endsTurn: usesTurn || won };
}

