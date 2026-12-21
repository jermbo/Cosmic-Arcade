import type { State } from '../core/types.ts';
import { BOSSES, type BossDef } from './data/bosses.ts';
import { CHARMS, type CharmEffect } from './data/charms.ts';
import { NUMBERS } from './data/numbers.ts';
import type { Streak } from './scoring.ts';
import { rollShop } from './shop.ts';

/** One table in play. Saved after every move. */
export interface TableState {
	seed: number;
	state: State;
	/** A target set by hand (the tutorial). Otherwise it comes from the run's index. */
	target?: number;
	moves: number;
	score: number;
	/** The pass through the stock now, from 1. */
	pass: number;
	/** Passes allowed this table. */
	passes: number;
	streak: Streak;
	/** Cards that scored this table. A card scores once, even if it comes back down. */
	scored: number[];
	/** Columns that counted a clear this table. */
	cleared: string[];
	/** Trick: the next card on a column ignores color. */
	anyColor: boolean;
	/** Trick: the next turnover keeps the streak. */
	hold: boolean;
	/** Turnovers left that keep the streak (Second Wind). */
	carry: number;
	/** The Charm a Muzzle boss turned off. */
	muzzled: string | null;
	bestStreak: number;
}

/** One choice in an opened pack. */
export type PackOption =
	| { kind: 'charm'; id: string }
	| { kind: 'trick'; id: string }
	| { kind: 'upgrade'; id: string; card: number };

export interface ShopState {
	packs: { id: string; bought: boolean }[];
	/** A bought pack not yet picked from, so a reload shows the same choices. */
	open: { pack: string; options: PackOption[] } | null;
}

export interface RunState {
	v: 1;
	/** The table being played, or next, from 0. */
	index: number;
	coins: number;
	charms: string[];
	tricks: string[];
	/** Card id to upgrade id. Stays for the run. */
	upgrades: Record<number, string>;
	phase: 'table' | 'shop' | 'won';
	endless: boolean;
	/** The boss twist of the current or next table. */
	boss: string | null;
	table: TableState | null;
	shop: ShopState | null;
	stats: { bestStreak: number; coinsEarned: number; cleared: number };
	recentBosses: string[];
	/** The tutorial: a rigged table and a shop tour. Never saved, and sets no best. */
	tutorial?: boolean;
}

export function newRun(): RunState {
	return {
		v: 1,
		index: 0,
		coins: NUMBERS.startCoins,
		charms: [],
		tricks: [],
		upgrades: {},
		phase: 'table',
		endless: false,
		boss: null,
		table: null,
		shop: null,
		stats: { bestStreak: 0, coinsEarned: 0, cleared: 0 },
		recentBosses: [],
	};
}

// ---------- the shape of a run ----------

export const isBoss = (index: number) => index % NUMBERS.bossEvery === NUMBERS.bossEvery - 1;
/** The set a table is in, from 1. */
export const setOf = (index: number) => Math.floor(index / NUMBERS.bossEvery) + 1;

export function targetFor(index: number): number {
	const rows = NUMBERS.targets.flat();
	if (index < rows.length) return rows[index];
	return Math.round(rows[rows.length - 1] * Math.pow(NUMBERS.endlessGrowth, index - rows.length + 1));
}

export function tableName(run: RunState, index = run.index): string {
	return run.endless || index >= NUMBERS.runTables ? `Table ${index + 1}` : `Table ${index + 1} of ${NUMBERS.runTables}`;
}

/** Picks the boss twist for a boss table: one not seen lately, from the sets reached. */
export function pickBoss(run: RunState, random = Math.random): string {
	const set = setOf(run.index);
	const ids = Object.keys(BOSSES).filter((id) => BOSSES[id].from <= set);
	const fresh = ids.filter((id) => !run.recentBosses.includes(id));
	const pool = fresh.length ? fresh : ids;
	const id = pool[Math.floor(random() * pool.length)];
	run.recentBosses = [...run.recentBosses, id].slice(-4);
	return id;
}

export function bossOf(run: RunState): BossDef | null {
	return run.boss ? BOSSES[run.boss] ?? null : null;
}

/** The Charm effects in play this table: a muzzled Charm is off. */
export function activeCharms(run: RunState): CharmEffect[] {
	const muzzled = run.table?.muzzled ?? null;
	return run.charms.filter((id) => id !== muzzled && CHARMS[id]).map((id) => CHARMS[id].effect);
}

// ---------- pay ----------

export interface Pay {
	base: number;
	/** Coins for passes not used. */
	passes: number;
	pot: number;
	allHome: number;
	total: number;
}

/** What a cleared table pays. Out of moves after the target pays the base only. */
export function payFor(run: RunState, how: 'cashout' | 'stuck' | 'allHome'): Pay {
	const table = run.table!;
	const target = table.target ?? targetFor(run.index);
	const base = isBoss(run.index) ? NUMBERS.bossPay : NUMBERS.basePay;
	if (how === 'stuck') return { base, passes: 0, pot: 0, allHome: 0, total: base };
	const passes = Math.max(0, table.passes - table.pass) * NUMBERS.coinPerPass;
	const over = Math.max(0, table.score - target);
	const noPot = bossOf(run)?.effect.kind === 'noPot';
	const pot = noPot ? 0 : Math.min(NUMBERS.potCap, Math.floor(over / (target * NUMBERS.potStep)));
	const allHome = how === 'allHome' ? NUMBERS.allHomeBonus : 0;
	return { base, passes, pot, allHome, total: base + passes + pot + allHome };
}

// ---------- moving through a run ----------

/** Go to the shop before the next table. Picks the next boss now, so the shop can show it. */
export function toShop(run: RunState) {
	run.phase = 'shop';
	run.table = null;
	run.shop = rollShop();
	run.boss = isBoss(run.index) ? pickBoss(run) : null;
}

/** A table was cleared: on to the shop, or the run is won. */
export function afterClear(run: RunState) {
	run.index++;
	run.table = null;
	if (run.index === NUMBERS.runTables && !run.endless) {
		run.phase = 'won';
		run.shop = null;
		return;
	}
	toShop(run);
}

/** After a won run, play on. */
export function goEndless(run: RunState) {
	run.endless = true;
	toShop(run);
}
