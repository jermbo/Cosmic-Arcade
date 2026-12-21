import { randomSeed } from '../core/rng.ts';
import { cloneState, type Move, type State } from '../core/types.ts';
import { Session, type Change, type ChangeKind } from '../game/session.ts';
import { CHARMS, type CharmEffect } from './data/charms.ts';
import { NUMBERS } from './data/numbers.ts';
import { TRICKS } from './data/tricks.ts';
import { UPGRADES, type UpgradeEffect } from './data/upgrades.ts';
import { emptyMods, KlonkRules } from './rules.ts';
import { activeCharms, bossOf, isBoss, payFor, pickBoss, targetFor, type Pay, type RunState, type TableState } from './run.ts';
import { saveRun } from './save.ts';
import {
	cardFlipped,
	cardHome,
	columnCleared,
	newStreak,
	streakCoins,
	streakValue,
	type HomeResult,
	type ScoreContext,
	type Streak,
} from './scoring.ts';

export type TableEvent =
	| { type: 'cash'; value: number; coins: number; cards: number }
	| { type: 'home'; card: number; result: HomeResult }
	| { type: 'clear' }
	| { type: 'coins'; coins: number };

export type EndHow = 'cashout' | 'stuck' | 'allHome';

export interface TableResult {
	cleared: boolean;
	how: EndHow;
	score: number;
	target: number;
	pay: Pay | null;
}

export interface TrickResult {
	ok: boolean;
	text: string;
}

/** The parts of a table that undo (Rewind) puts back. Rewind never goes back past a turnover. */
interface Snapshot {
	kind: ChangeKind;
	/** This step turned the stock over. */
	turn: boolean;
	streak: Streak;
	score: number;
	scored: number[];
	cleared: string[];
	anyColor: boolean;
	bestStreak: number;
	coins: number;
	coinsEarned: number;
	upgrades: Record<number, string>;
}

function charmsOf(run: RunState, muzzled: string | null): CharmEffect[] {
	return run.charms.filter((id) => id !== muzzled && CHARMS[id]).map((id) => CHARMS[id].effect);
}

function buildRules(run: RunState, seed: number, muzzled: string | null, anyColor: boolean): KlonkRules {
	const boss = bossOf(run)?.effect ?? null;
	const mods = emptyMods();
	mods.anyCardEmpty = charmsOf(run, muzzled).some((c) => c.kind === 'anyCardEmpty');
	mods.lockedDoors = boss?.kind === 'lockedDoors';
	mods.buried = boss?.kind === 'buried' ? boss.cards : 0;
	mods.anyColor = anyColor;
	for (const key in run.upgrades) {
		const kind = UPGRADES[run.upgrades[key]]?.effect.kind;
		if (kind === 'wild') mods.wild.add(Number(key));
		if (kind === 'stone') mods.stone.add(Number(key));
	}
	return new KlonkRules({ draw: boss?.kind === 'drawThree' ? 3 : 1, suits: 1 }, seed, mods);
}

/** Deal a new table for the run's current index. */
export function beginTable(run: RunState, random = Math.random) {
	if (isBoss(run.index)) run.boss ??= pickBoss(run, random);
	else run.boss = null;
	const boss = bossOf(run)?.effect ?? null;
	const muzzled = boss?.kind === 'muzzle' && run.charms.length ? run.charms[Math.floor(random() * run.charms.length)] : null;
	const charms = charmsOf(run, muzzled);
	let passes = NUMBERS.passesPerTable;
	let carry = 0;
	for (const c of charms) {
		if (c.kind === 'extraPasses') passes += c.passes;
		if (c.kind === 'carryStreak') carry += c.count;
	}
	if (boss?.kind === 'passes') passes += boss.delta;
	const seed = randomSeed();
	const rules = buildRules(run, seed, muzzled, false);
	run.table = {
		seed,
		state: rules.initial(),
		moves: 0,
		score: 0,
		pass: 1,
		passes: Math.max(1, passes),
		streak: newStreak(),
		scored: [],
		cleared: [],
		anyColor: false,
		hold: false,
		carry,
		muzzled,
		bestStreak: 0,
	};
	run.phase = 'table';
	run.shop = null;
}

/** One table in play: wraps a Klondike session and adds the passes, the streak and the score. No DOM. */
export class KlonkTable {
	readonly run: RunState;
	readonly t: TableState;
	readonly rules: KlonkRules;
	readonly session: Session;
	readonly ctx: ScoreContext;
	readonly target: number;
	ended = false;
	onEvent: (event: TableEvent) => void = () => {};
	onChange: (change: Change) => void = () => {};
	onAllHome: () => void = () => {};
	private prev: State;
	private snaps: Snapshot[] = [];

	constructor(run: RunState) {
		this.run = run;
		this.t = run.table!;
		this.target = this.t.target ?? targetFor(run.index);
		this.rules = buildRules(run, this.t.seed, this.t.muzzled, this.t.anyColor);
		this.session = new Session('klondike', this.rules.opts, this.t.seed, undefined, { rules: this.rules, track: false });
		this.session.state = this.t.state;
		this.session.moves = this.t.moves;
		this.session.started = this.t.moves > 0;
		this.prev = this.t.state;
		this.ctx = { charms: activeCharms(run), boss: bossOf(run)?.effect ?? null, random: Math.random };
		this.session.onChange = (change) => this.handle(change);
		this.session.onWin = () => this.onAllHome();
	}

	upgradeOf(id: number): UpgradeEffect | null {
		const key = this.run.upgrades[id];
		return key ? UPGRADES[key]?.effect ?? null : null;
	}

	/** The live streak's value, if it cashed in now. */
	streakValue(): number {
		return streakValue(this.t.streak, this.ctx);
	}

	canCashOut(): boolean {
		return !this.ended && this.t.score + this.streakValue() >= this.target;
	}

	/** Passes left after this one. */
	get passesLeft(): number {
		return Math.max(0, this.t.passes - this.t.pass);
	}

	/** The stock is empty and the waste can turn over: the next tap ends the pass. */
	canTurnOver(): boolean {
		const piles = this.session.state.piles;
		return piles.stock.length === 0 && piles.waste.length > 0 && this.passesLeft > 0;
	}

	/** Tap the stock. Drawing is free; turning the waste over ends the pass, if one is left. */
	draw(): 'ok' | 'turned' | 'lastPass' | 'empty' {
		if (this.ended) return 'empty';
		this.session.flush();
		const piles = this.session.state.piles;
		if (piles.stock.length === 0) {
			if (piles.waste.length === 0) return 'empty';
			if (this.passesLeft <= 0) return 'lastPass';
			return this.session.stock() === true ? 'turned' : 'empty';
		}
		return this.session.stock() === true ? 'ok' : 'empty';
	}

	/** No useful move, no card left to draw, and no turnover left. */
	isStuck(): boolean {
		if (this.ended || this.session.won) return false;
		this.session.flush();
		const state = this.session.state;
		if (state.piles.stock.length > 0 || this.canTurnOver()) return false;
		return !this.rules.hints(state).some((h) => h.kind === 'move');
	}

	/** End the table. The streak cashes in first. */
	/** A card that can go straight home now: the top of a column, or the waste top. No draws, no column moves. */
	homeMove(): Move | null {
		if (this.ended) return null;
		this.session.flush();
		const state = this.session.state;
		for (const from of this.rules.pileIds) {
			const kind = this.rules.kind(from);
			if (kind !== 'tableau' && kind !== 'waste') continue;
			const index = state.piles[from].length - 1;
			if (index < 0 || !state.piles[from][index].up) continue;
			for (const to of this.rules.pileIds) {
				if (this.rules.kind(to) !== 'foundation') continue;
				const move = { from, index, to };
				if (this.rules.canMove(state, move)) return move;
			}
		}
		return null;
	}

	end(how: EndHow): TableResult {
		this.session.flush();
		this.ended = true;
		this.session.won = true; // the table takes no more input
		this.cashIn();
		const t = this.t;
		const cleared = t.score >= this.target;
		let pay: Pay | null = null;
		if (cleared) {
			pay = payFor(this.run, how);
			this.addCoins(pay.total);
			this.run.stats.cleared++;
		}
		// Not saved here: the run saves when the player moves on. A tab closed now replays the end.
		return { cleared, how, score: t.score, target: this.target, pay };
	}

	useTrick(slot: number): TrickResult {
		const id = this.run.tricks[slot];
		const trick = id ? TRICKS[id] : null;
		if (!trick || this.ended) return { ok: false, text: 'No Trick there.' };
		this.session.flush();
		const t = this.t;
		const effect = trick.effect;
		let text = `${trick.name}.`;
		if (effect.kind === 'rewind') {
			let steps = 0;
			while (steps < effect.moves && this.session.canUndo() && this.snaps.length && !this.snaps[this.snaps.length - 1].turn) {
				this.session.undo();
				steps++;
			}
			if (!steps) return { ok: false, text: 'Nothing to rewind since your last turnover.' };
			text = `Rewind: ${steps} move${steps > 1 ? 's' : ''} back.`;
		} else if (effect.kind === 'peek') {
			const stock = this.session.state.piles.stock;
			if (!stock.length) return { ok: false, text: 'The stock is empty. Nothing to peek at.' };
			const next = stock.slice(-effect.cards).reverse().map((c) => this.rules.cardLabel(c.id));
			text = `Next in the stock: ${next.join(' · ')}`;
		} else if (effect.kind === 'passes') {
			t.passes += effect.passes;
			text = `+${effect.passes} pass${effect.passes > 1 ? 'es' : ''}.`;
		} else if (effect.kind === 'lift') {
			const next = this.lifted();
			if (!next) return { ok: false, text: 'No face-down cards to lift.' };
			this.removeTrick(slot);
			this.session.applyState(next);
			return { ok: true, text: 'Lift: a card turns up.' };
		} else if (effect.kind === 'anyColor') {
			t.anyColor = true;
			this.rules.mods.anyColor = true;
			text = 'Any Color: the next card on a column ignores color.';
		} else if (effect.kind === 'hold') {
			t.hold = true;
			text = 'Hold: your next turnover keeps the streak going.';
		}
		this.removeTrick(slot);
		this.persist();
		return { ok: true, text };
	}

	private removeTrick(slot: number) {
		this.run.tricks = this.run.tricks.filter((_, i) => i !== slot);
	}

	/** Lift: the deepest face-down card in the column that hides the most turns up. */
	private lifted(): State | null {
		const state = this.session.state;
		let best: string | null = null;
		let most = 0;
		for (let col = 0; col < 7; col++) {
			const pile = `t${col}`;
			const hidden = state.piles[pile].filter((c) => !c.up).length;
			if (hidden > most) {
				most = hidden;
				best = pile;
			}
		}
		if (!best) return null;
		const next = cloneState(state);
		const cards = next.piles[best];
		const firstUp = cards.findIndex((c) => c.up);
		const at = firstUp < 0 ? cards.length - 1 : firstUp - 1;
		cards[at].up = true;
		return next;
	}

	persist() {
		this.t.state = this.session.state;
		this.t.moves = this.session.moves;
		saveRun(this.run);
	}

	dispose() {
		this.session.dispose();
		this.onEvent = () => {};
		this.onChange = () => {};
		this.onAllHome = () => {};
	}

	// ---------- scoring ----------

	private snap(kind: ChangeKind, turn: boolean): Snapshot {
		const t = this.t;
		return {
			kind,
			turn,
			streak: { ...t.streak },
			score: t.score,
			scored: t.scored.slice(),
			cleared: t.cleared.slice(),
			anyColor: t.anyColor,
			bestStreak: t.bestStreak,
			coins: this.run.coins,
			coinsEarned: this.run.stats.coinsEarned,
			upgrades: { ...this.run.upgrades },
		};
	}

	private restore(snap: Snapshot) {
		const t = this.t;
		t.streak = snap.streak;
		t.score = snap.score;
		t.scored = snap.scored;
		t.cleared = snap.cleared;
		t.anyColor = snap.anyColor;
		t.bestStreak = snap.bestStreak;
		this.run.coins = snap.coins;
		this.run.stats.coinsEarned = snap.coinsEarned;
		this.run.upgrades = snap.upgrades;
		this.rules.mods.anyColor = snap.anyColor;
		this.syncUpgradeMods();
	}

	private syncUpgradeMods() {
		const mods = this.rules.mods;
		mods.wild.clear();
		mods.stone.clear();
		for (const key in this.run.upgrades) {
			const kind = UPGRADES[this.run.upgrades[key]]?.effect.kind;
			if (kind === 'wild') mods.wild.add(Number(key));
			if (kind === 'stone') mods.stone.add(Number(key));
		}
	}

	private handle(change: Change) {
		const before = this.prev;
		const after = this.session.state;
		const history = this.session.history.length;
		if (change.kind === 'undo') {
			let last: Snapshot | null = null;
			while (this.snaps.length > history) last = this.snaps.pop()!;
			if (last) this.restore(last);
		} else {
			const turn = change.kind === 'stock' && change.stock === 'redeal';
			while (this.snaps.length < history) this.snaps.push(this.snap(change.kind, turn));
			if (change.kind === 'stock') this.afterStock(change);
			else this.score(before, after, change);
		}
		this.prev = after;
		this.persist();
		this.onChange(change);
	}

	/** Drawing is free. Turning the stock over ends the pass and cashes the streak in. */
	private afterStock(change: Change) {
		if (change.stock !== 'redeal') return;
		const t = this.t;
		t.pass++;
		if (t.hold) t.hold = false;
		else if (t.carry > 0) t.carry--;
		else this.cashIn();
	}

	private score(before: State, after: State, change: Change) {
		const t = this.t;
		const rules = this.rules;
		// Face-down cards turned up. A Trick's Lift does not score.
		if (change.kind !== 'trick') {
			const upBefore = new Set<number>();
			for (const pile in before.piles) for (const c of before.piles[pile]) if (c.up) upBefore.add(c.id);
			for (let col = 0; col < 7; col++) {
				for (const c of after.piles[`t${col}`]) if (c.up && !upBefore.has(c.id)) cardFlipped(t.streak, this.ctx);
			}
		}
		// Cards home for the first time this table.
		const scored = new Set(t.scored);
		for (let f = 0; f < 4; f++) {
			for (const c of after.piles[`f${f}`]) {
				if (scored.has(c.id)) continue;
				scored.add(c.id);
				t.scored.push(c.id);
				const result = cardHome(t.streak, rules.card(c.id), this.upgradeOf(c.id), this.ctx);
				if (result.coins) this.addCoins(result.coins);
				if (result.glassBroke) {
					delete this.run.upgrades[c.id];
					this.syncUpgradeMods();
				}
				this.onEvent({ type: 'home', card: c.id, result });
			}
		}
		// Columns emptied for the first time this table.
		for (let col = 0; col < 7; col++) {
			const pile = `t${col}`;
			if (before.piles[pile].length && !after.piles[pile].length && !t.cleared.includes(pile)) {
				t.cleared.push(pile);
				columnCleared(t.streak, this.ctx);
				this.onEvent({ type: 'clear' });
			}
		}
		// Any Color is spent on the next card placed on a column.
		if (change.kind === 'move' && t.anyColor && change.moved.some((id) => this.pileOf(after, id)?.startsWith('t'))) {
			t.anyColor = false;
			rules.mods.anyColor = false;
		}
	}

	private pileOf(state: State, id: number): string | null {
		for (const pile in state.piles) if (state.piles[pile].some((c) => c.id === id)) return pile;
		return null;
	}

	private cashIn() {
		const t = this.t;
		const streak = t.streak;
		if (streak.cards === 0) {
			t.streak = newStreak();
			return;
		}
		const value = streakValue(streak, this.ctx);
		const coins = streakCoins(streak, this.ctx);
		t.score += value;
		t.bestStreak = Math.max(t.bestStreak, value);
		this.run.stats.bestStreak = Math.max(this.run.stats.bestStreak, value);
		if (coins) this.addCoins(coins);
		t.streak = newStreak();
		this.onEvent({ type: 'cash', value, coins, cards: streak.cards });
	}

	private addCoins(coins: number) {
		this.run.coins += coins;
		this.run.stats.coinsEarned += coins;
	}
}
