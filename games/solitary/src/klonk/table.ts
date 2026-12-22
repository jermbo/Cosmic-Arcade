import { randomSeed } from '../core/rng.ts';
import { cloneState, type Move, type State } from '../core/types.ts';
import { Session, type Change } from '../game/session.ts';
import { FOUNDATIONS, TABLEAU } from '../rules/klondike.ts';
import { CHARMS, type CharmEffect } from './data/charms.ts';
import { NUMBERS } from './data/numbers.ts';
import { TRICKS, type TrickEffect } from './data/tricks.ts';
import { UPGRADES, type UpgradeEffect } from './data/upgrades.ts';
import { emptyMods, KlonkRules, type KlonkMods } from './rules.ts';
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
} from './scoring.ts';
import { restoreSnapshot, takeSnapshot, type Snapshot } from './snapshots.ts';

export type TableEvent =
	| { type: 'cash'; value: number; coins: number; cards: number }
	| { type: 'home'; card: number; result: HomeResult }
	| { type: 'clear' };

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

export type DrawResult = 'drew' | 'turned' | 'lastPass' | 'empty';

// ---------- dealing ----------

function charmsOf(run: RunState, muzzled: string | null): CharmEffect[] {
	return run.charms.filter((id) => id !== muzzled && CHARMS[id]).map((id) => CHARMS[id].effect);
}

/** Put the run's Wild and Stone cards into the rules. */
function syncUpgradeMods(mods: KlonkMods, upgrades: Record<number, string>) {
	mods.wild.clear();
	mods.stone.clear();
	for (const key in upgrades) {
		const kind = UPGRADES[upgrades[key]]?.effect.kind;
		if (kind === 'wild') mods.wild.add(Number(key));
		if (kind === 'stone') mods.stone.add(Number(key));
	}
}

function buildRules(run: RunState, progress: Pick<TableState, 'seed' | 'muzzled' | 'anyColor'>): KlonkRules {
	const boss = bossOf(run)?.effect ?? null;
	const mods = emptyMods();
	mods.anyCardEmpty = charmsOf(run, progress.muzzled).some((c) => c.kind === 'anyCardEmpty');
	mods.lockedDoors = boss?.kind === 'lockedDoors';
	mods.buried = boss?.kind === 'buried' ? boss.cards : 0;
	mods.anyColor = progress.anyColor;
	syncUpgradeMods(mods, run.upgrades);
	return new KlonkRules({ draw: boss?.kind === 'drawThree' ? 3 : 1, suits: 1 }, progress.seed, mods);
}

/** Passes this table, and turnovers that keep the streak, from Charms and the boss. */
function passesFor(run: RunState, muzzled: string | null): { passes: number; carry: number } {
	let passes = NUMBERS.passesPerTable;
	let carry = 0;
	for (const c of charmsOf(run, muzzled)) {
		if (c.kind === 'extraPasses') passes += c.passes;
		if (c.kind === 'carryStreak') carry += c.count;
	}
	const boss = bossOf(run)?.effect;
	if (boss?.kind === 'passes') passes += boss.delta;
	return { passes: Math.max(1, passes), carry };
}

/** Deal a new table for the run's current index. */
export function beginTable(run: RunState, random = Math.random) {
	if (isBoss(run.index)) run.boss ??= pickBoss(run, random);
	else run.boss = null;
	const boss = bossOf(run)?.effect;
	const muzzled = boss?.kind === 'muzzle' && run.charms.length ? run.charms[Math.floor(random() * run.charms.length)] : null;
	const seed = randomSeed();
	const rules = buildRules(run, { seed, muzzled, anyColor: false });
	run.table = {
		seed,
		state: rules.initial(),
		moves: 0,
		score: 0,
		pass: 1,
		...passesFor(run, muzzled),
		streak: newStreak(),
		scored: [],
		cleared: [],
		anyColor: false,
		hold: false,
		muzzled,
		bestStreak: 0,
	};
	run.phase = 'table';
	run.shop = null;
}

// ---------- one table in play ----------

/** One table in play: wraps a Klondike session and adds the passes, the streak and the score. No DOM. */
export class KlonkTable {
	readonly run: RunState;
	/** The saved state of this table: score, pass, streak and the rest. */
	readonly progress: TableState;
	readonly rules: KlonkRules;
	readonly session: Session;
	readonly ctx: ScoreContext;
	readonly target: number;
	ended = false;
	onEvent: (event: TableEvent) => void = () => {};
	onChange: (change: Change) => void = () => {};
	onAllHome: () => void = () => {};
	private prev: State;
	/** One for each step in the session's history, to undo the score along with the cards. */
	private snaps: Snapshot[] = [];

	constructor(run: RunState) {
		this.run = run;
		this.progress = run.table!;
		this.target = this.progress.target ?? targetFor(run.index);
		this.rules = buildRules(run, this.progress);
		this.session = new Session('klondike', this.rules.opts, this.progress.seed, undefined, { rules: this.rules, track: false });
		this.session.state = this.progress.state;
		this.session.moves = this.progress.moves;
		this.session.started = this.progress.moves > 0;
		this.prev = this.progress.state;
		this.ctx = { charms: activeCharms(run), boss: bossOf(run)?.effect ?? null, random: Math.random };
		this.session.onChange = (change) => this.handle(change);
		this.session.onWin = () => this.onAllHome();
	}

	// ---------- questions ----------

	/** The live streak's value, if it cashed in now. */
	streakValue(): number {
		return streakValue(this.progress.streak, this.ctx);
	}

	canCashOut(): boolean {
		return !this.ended && this.progress.score + this.streakValue() >= this.target;
	}

	/** Passes left after this one. */
	get passesLeft(): number {
		return Math.max(0, this.progress.passes - this.progress.pass);
	}

	/** The stock is empty and the waste can turn over: the next tap ends the pass. */
	canTurnOver(): boolean {
		const piles = this.session.state.piles;
		return piles.stock.length === 0 && piles.waste.length > 0 && this.passesLeft > 0;
	}

	/** No useful move, no card left to draw, and no turnover left. */
	isStuck(): boolean {
		if (this.ended || this.session.won) return false;
		this.session.flush();
		const state = this.session.state;
		if (state.piles.stock.length > 0 || this.canTurnOver()) return false;
		return !this.rules.hints(state).some((h) => h.kind === 'move');
	}

	/** A card that can go straight home now: the top of a column, or the waste top. No draws, no column moves. */
	homeMove(): Move | null {
		if (this.ended) return null;
		this.session.flush();
		const state = this.session.state;
		for (const from of [...TABLEAU, 'waste']) {
			const index = state.piles[from].length - 1;
			if (index < 0 || !state.piles[from][index].up) continue;
			const to = FOUNDATIONS.find((pile) => this.rules.canMove(state, { from, index, to: pile }));
			if (to) return { from, index, to };
		}
		return null;
	}

	// ---------- actions ----------

	/** Tap the stock. Drawing is free; turning the waste over ends the pass, if one is left. */
	draw(): DrawResult {
		if (this.ended) return 'empty';
		this.session.flush();
		const piles = this.session.state.piles;
		if (piles.stock.length > 0) return this.session.stock() === true ? 'drew' : 'empty';
		if (piles.waste.length === 0) return 'empty';
		if (this.passesLeft <= 0) return 'lastPass';
		return this.session.stock() === true ? 'turned' : 'empty';
	}

	/** End the table. The streak cashes in first, then a cleared table pays. */
	end(how: EndHow): TableResult {
		this.session.flush();
		this.ended = true;
		this.session.won = true; // the table takes no more input
		this.cashIn();
		const cleared = this.progress.score >= this.target;
		let pay: Pay | null = null;
		if (cleared) {
			pay = payFor(this.run, how);
			this.addCoins(pay.total);
			this.run.stats.cleared++;
		}
		// Not saved here: the run saves when the player moves on. A tab closed now replays the end.
		return { cleared, how, score: this.progress.score, target: this.target, pay };
	}

	/** Stop the table with no cash in and no pay: the player ended the run. */
	abandon() {
		this.ended = true;
		this.session.won = true;
	}

	useTrick(slot: number): TrickResult {
		const trick = TRICKS[this.run.tricks[slot]];
		if (!trick || this.ended) return { ok: false, text: 'No Trick there.' };
		this.session.flush();
		const result = this.applyTrick(trick.name, trick.effect);
		if (!result.ok) return result;
		this.run.tricks = this.run.tricks.filter((_, i) => i !== slot);
		this.persist();
		return result;
	}

	persist() {
		this.progress.state = this.session.state;
		this.progress.moves = this.session.moves;
		saveRun(this.run);
	}

	dispose() {
		this.session.dispose();
		this.onEvent = () => {};
		this.onChange = () => {};
		this.onAllHome = () => {};
	}

	// ---------- Tricks ----------

	private applyTrick(name: string, effect: TrickEffect): TrickResult {
		switch (effect.kind) {
			case 'rewind':
				return this.rewind(effect.moves);
			case 'peek':
				return this.peek(effect.cards);
			case 'passes':
				this.progress.passes += effect.passes;
				return { ok: true, text: `+${effect.passes} pass${effect.passes > 1 ? 'es' : ''}.` };
			case 'lift':
				return this.lift();
			case 'anyColor':
				this.progress.anyColor = true;
				this.rules.mods.anyColor = true;
				return { ok: true, text: `${name}: the next card on a column ignores color.` };
			case 'hold':
				this.progress.hold = true;
				return { ok: true, text: `${name}: your next turnover keeps the streak going.` };
		}
	}

	/** Undo up to `moves` moves, but never back past a turnover. */
	private rewind(moves: number): TrickResult {
		let steps = 0;
		while (steps < moves && this.session.canUndo() && this.canRewindStep()) {
			this.session.undo();
			steps++;
		}
		if (!steps) return { ok: false, text: 'Nothing to rewind since your last turnover.' };
		return { ok: true, text: `Rewind: ${steps} move${steps > 1 ? 's' : ''} back.` };
	}

	/** The last step is not a turnover. */
	private canRewindStep(): boolean {
		const last = this.snaps.at(-1);
		return Boolean(last) && !last!.turn;
	}

	private peek(cards: number): TrickResult {
		const stock = this.session.state.piles.stock;
		if (!stock.length) return { ok: false, text: 'The stock is empty. Nothing to peek at.' };
		const next = stock.slice(-cards).reverse().map((c) => this.rules.cardLabel(c.id));
		return { ok: true, text: `Next in the stock: ${next.join(' · ')}` };
	}

	/** The deepest face-down card in the column that hides the most turns up. */
	private lift(): TrickResult {
		const next = liftedState(this.session.state);
		if (!next) return { ok: false, text: 'No face-down cards to lift.' };
		this.session.applyState(next);
		return { ok: true, text: 'Lift: a card turns up.' };
	}

	// ---------- each change to the cards ----------

	private handle(change: Change) {
		const after = this.session.state;
		if (change.kind === 'undo') this.undoScore();
		else {
			this.keepSnapshots(change);
			if (change.kind === 'stock') this.afterStock(change);
			else this.score(this.prev, after, change);
		}
		this.prev = after;
		this.persist();
		this.onChange(change);
	}

	/** One snapshot for each history step, so undo can put the score back. */
	private keepSnapshots(change: Change) {
		const turn = change.kind === 'stock' && change.stock === 'redeal';
		const history = this.session.history.length;
		while (this.snaps.length < history) this.snaps.push(takeSnapshot(this.run, this.progress, change.kind, turn));
	}

	private undoScore() {
		let last: Snapshot | null = null;
		while (this.snaps.length > this.session.history.length) last = this.snaps.pop()!;
		if (!last) return;
		restoreSnapshot(this.run, this.progress, last);
		this.rules.mods.anyColor = last.anyColor;
		syncUpgradeMods(this.rules.mods, this.run.upgrades);
	}

	/** Drawing is free. Turning the stock over ends the pass and cashes the streak in. */
	private afterStock(change: Change) {
		if (change.stock !== 'redeal') return;
		const progress = this.progress;
		progress.pass++;
		if (progress.hold) progress.hold = false;
		else if (progress.carry > 0) progress.carry--;
		else this.cashIn();
	}

	private score(before: State, after: State, change: Change) {
		if (change.kind !== 'trick') this.scoreFlips(before, after); // Lift's card turns up for free
		this.scoreCardsHome(after);
		this.scoreClears(before, after);
		if (change.kind === 'move') this.spendAnyColor(after, change.moved);
	}

	/** Each face-down card turned up adds to the streak. */
	private scoreFlips(before: State, after: State) {
		const upBefore = new Set<number>();
		for (const pile in before.piles) for (const c of before.piles[pile]) if (c.up) upBefore.add(c.id);
		for (const pile of TABLEAU) {
			for (const c of after.piles[pile]) if (c.up && !upBefore.has(c.id)) cardFlipped(this.progress.streak, this.ctx);
		}
	}

	/** A card home for the first time this table scores. */
	private scoreCardsHome(after: State) {
		const scored = new Set(this.progress.scored);
		for (const pile of FOUNDATIONS) {
			for (const c of after.piles[pile]) {
				if (scored.has(c.id)) continue;
				scored.add(c.id);
				this.cardHome(c.id);
			}
		}
	}

	private cardHome(id: number) {
		this.progress.scored.push(id);
		const result = cardHome(this.progress.streak, this.rules.card(id), this.upgradeOf(id), this.ctx);
		if (result.coins) this.addCoins(result.coins);
		if (result.glassBroke) {
			delete this.run.upgrades[id];
			syncUpgradeMods(this.rules.mods, this.run.upgrades);
		}
		this.onEvent({ type: 'home', card: id, result });
	}

	/** A column emptied for the first time this table adds to the mult. */
	private scoreClears(before: State, after: State) {
		const cleared = this.progress.cleared;
		for (const pile of TABLEAU) {
			const emptied = before.piles[pile].length > 0 && after.piles[pile].length === 0;
			if (!emptied || cleared.includes(pile)) continue;
			cleared.push(pile);
			columnCleared(this.progress.streak, this.ctx);
			this.onEvent({ type: 'clear' });
		}
	}

	/** Any Color lasts until a card is placed on a column. */
	private spendAnyColor(after: State, moved: number[]) {
		if (!this.progress.anyColor) return;
		const onColumn = TABLEAU.some((pile) => after.piles[pile].some((c) => moved.includes(c.id)));
		if (!onColumn) return;
		this.progress.anyColor = false;
		this.rules.mods.anyColor = false;
	}

	private upgradeOf(id: number): UpgradeEffect | null {
		const key = this.run.upgrades[id];
		return key ? (UPGRADES[key]?.effect ?? null) : null;
	}

	private cashIn() {
		const streak = this.progress.streak;
		this.progress.streak = newStreak();
		if (streak.cards === 0) return;
		const value = streakValue(streak, this.ctx);
		const coins = streakCoins(streak, this.ctx);
		this.progress.score += value;
		this.progress.bestStreak = Math.max(this.progress.bestStreak, value);
		this.run.stats.bestStreak = Math.max(this.run.stats.bestStreak, value);
		if (coins) this.addCoins(coins);
		this.onEvent({ type: 'cash', value, coins, cards: streak.cards });
	}

	private addCoins(coins: number) {
		this.run.coins += coins;
		this.run.stats.coinsEarned += coins;
	}
}

/** The deepest face-down card in the column that hides the most turns up. Null when none is face down. */
function liftedState(state: State): State | null {
	const hidden = (pile: string) => state.piles[pile].filter((c) => !c.up).length;
	const column = TABLEAU.reduce<string | null>((best, pile) => (hidden(pile) > (best ? hidden(best) : 0) ? pile : best), null);
	if (!column) return null;
	const next = cloneState(state);
	const cards = next.piles[column];
	const firstUp = cards.findIndex((c) => c.up);
	cards[firstUp < 0 ? cards.length - 1 : firstUp - 1].up = true;
	return next;
}
