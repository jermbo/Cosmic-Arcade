import { sfx, unlockAudio } from '../../audio/sfx.ts';
import type { Move } from '../../core/types.ts';
import type { Change, Session } from '../../game/session.ts';
import { Board } from '../../ui/board.ts';
import type { CardRef } from '../../ui/card-ref.ts';
import { dialogOpen } from '../../ui/dialogs.ts';
import { GameKeyboard } from '../../ui/game-keyboard.ts';
import type { GamePlaySurface } from '../../ui/game-play.ts';
import { GamePointer } from '../../ui/game-pointer.ts';
import { TRICKS } from '../data/tricks.ts';
import { UPGRADES } from '../data/upgrades.ts';
import { bossOf, tableName } from '../run.ts';
import { streakMult, type HomeResult } from '../scoring.ts';
import type { EndHow, KlonkTable, TableEvent } from '../table.ts';
import { COACH_HTML, CoachBubble, type CoachStepView } from './coach-bubble.ts';
import { openDeck } from './deck-view.ts';
import { plural } from './html.ts';
import { confirmUseTrick, showCharmInfo } from './item-dialogs.ts';
import { noMovesLeft } from './klonk-dialogs.ts';
import { bump, HUD_BAR_HTML, HUD_TOP_HTML, KlonkHud } from './klonk-hud.ts';
import { StockTag } from './stock-tag.ts';

/** How long a still table waits before it checks for "no moves left". */
const STUCK_DELAY_MS = 900;
const TOAST_MS = 2600;

export interface KlonkViewHooks {
	pause(): void;
	/** The tutorial coach: "Got it" or "Skip". */
	coach(action: 'next' | 'skip'): void;
	/** The table is over: by cash out, no moves, or all cards home. */
	end(how: EndHow): void;
}

/** The Klonk table screen: the HUD, the cards, and the feedback as cards score. Plays through GamePlaySurface. */
export class KlonkView implements GamePlaySurface {
	readonly el: HTMLElement;
	readonly board: Board;
	table!: KlonkTable;
	/** Runs after each HUD refresh: the tutorial coach looks at the table here. */
	onRefresh: () => void = () => {};
	private hooks: KlonkViewHooks;
	private hud: KlonkHud;
	private coach: CoachBubble;
	private stockTag = new StockTag();
	private toastEl: HTMLElement;
	private popsEl: HTMLElement;
	private liveEl: HTMLElement;
	private stuckTimer = 0;
	private toastTimer = 0;

	constructor(hooks: KlonkViewHooks) {
		this.hooks = hooks;
		this.el = document.createElement('section');
		this.el.className = 'game klonk-game';
		this.el.hidden = true;
		this.el.innerHTML = `
			<main class="board" aria-label="Card table"></main>
			${HUD_TOP_HTML}
			${HUD_BAR_HTML}
			<div class="klonk-pops" aria-hidden="true"></div>
			${COACH_HTML}
			<div class="toast" role="status" aria-live="polite"></div>
			<div class="sr-only" aria-live="assertive" data-live></div>`;
		this.board = new Board(this.el.querySelector<HTMLElement>('.board')!);
		this.hud = new KlonkHud(this.el);
		this.coach = new CoachBubble(this.el, this.hud, this.board, (text) => this.say(text));
		this.toastEl = this.el.querySelector<HTMLElement>('.toast')!;
		this.popsEl = this.el.querySelector<HTMLElement>('.klonk-pops')!;
		this.liveEl = this.el.querySelector<HTMLElement>('[data-live]')!;
		this.el.addEventListener('click', (e) => this.onClick(e));
		new GamePointer(this).bind(this.board.el);
		new GameKeyboard(this).bind(this.board.el);
		new ResizeObserver(() => {
			if (!this.table) return;
			this.board.measure();
			this.board.snapToLayout();
		}).observe(this.board.el);
	}

	get session(): Session {
		return this.table.session;
	}

	start(table: KlonkTable, how: 'deal' | 'instant') {
		this.stop();
		this.table = table;
		table.onChange = (change) => this.onChange(change);
		table.onEvent = (event) => this.onEvent(event);
		table.onAllHome = () => this.hooks.end('allHome');
		this.board.clearCelebration();
		this.board.attach(table.session);
		this.board.table.append(this.stockTag.el);
		this.markUpgrades();
		if (how === 'deal') {
			this.board.dealIn();
			sfx.newDeal();
		} else this.board.snapToLayout();
		table.session.settingsChanged(how === 'deal' ? 1000 : 200);
		this.hud.reset();
		this.refresh();
		this.greet(how);
		this.scheduleStuck();
	}

	stop() {
		clearTimeout(this.stuckTimer);
		this.table?.dispose();
	}

	focusBoard() {
		this.board.slot('t0').focus({ preventScroll: true });
	}

	refresh() {
		this.hud.refresh(this.table);
		this.stockTag.update(this.table, this.board);
		this.onRefresh();
	}

	setCoach(step: CoachStepView | null) {
		this.coach.show(step);
	}

	/** Upgraded cards wear a mark. A Blindfold boss hides them. */
	markUpgrades() {
		const run = this.table.run;
		const hidden = bossOf(run)?.effect.kind === 'blindfold';
		for (const card of this.table.rules.deck) {
			const el = this.board.card(card.id);
			const upgrade = hidden ? undefined : run.upgrades[card.id];
			if (upgrade) el.dataset.upgrade = upgrade;
			else delete el.dataset.upgrade;
		}
	}

	toast(text: string, ms = TOAST_MS) {
		this.toastEl.textContent = text;
		this.toastEl.classList.add('is-on');
		clearTimeout(this.toastTimer);
		this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('is-on'), ms);
	}

	/** Read text out to a screen reader. */
	say(text: string) {
		this.liveEl.textContent = '';
		window.setTimeout(() => (this.liveEl.textContent = text), 30);
	}

	/** The table name and target, and on a fresh table, that the target is all it takes. */
	private greet(how: 'deal' | 'instant') {
		const table = this.table;
		const boss = bossOf(table.run);
		this.say(`${tableName(table.run)}. Target ${table.target}.${boss ? ` Boss: ${boss.name}. ${boss.text}` : ''}`);
		if (table.progress.moves > 0 || table.run.tutorial) return;
		window.setTimeout(() => {
			if (this.table === table) this.toast(`Reach ${table.target} to clear. You do not need to finish the deal.`, 4200);
		}, how === 'deal' ? 1200 : 300);
	}

	// ---------- taps on the HUD ----------

	private onClick(e: MouseEvent) {
		const el = e.target as HTMLElement;
		const coach = el.closest<HTMLElement>('[data-coach]')?.dataset.coach;
		if (coach === 'next' || coach === 'skip') {
			this.hooks.coach(coach);
			return;
		}
		const target = el.closest<HTMLElement>('[data-act], [data-charm], [data-trick]');
		if (!target || !this.table) return;
		unlockAudio();
		if (target.dataset.charm) this.showCharm(target.dataset.charm);
		else if (target.dataset.trick) this.offerTrick(Number(target.dataset.trick));
		else this.runAction(target.dataset.act ?? '');
	}

	private runAction(act: string) {
		const actions: Record<string, () => void> = {
			pause: () => this.hooks.pause(),
			deck: () => this.showDeck(),
			cash: () => this.cashOut(),
			finish: () => this.finish(),
		};
		actions[act]?.();
	}

	private showDeck() {
		this.session.flush();
		openDeck(this.table.run, this.session.state);
	}

	private showCharm(id: string) {
		const muzzled = this.table.progress.muzzled === id;
		showCharmInfo(id, muzzled ? 'The Muzzle boss turned this Charm off for this table.' : '');
	}

	private offerTrick(slot: number) {
		const id = this.table.run.tricks[slot];
		if (!id || this.table.ended) return;
		this.cancelHold();
		confirmUseTrick(id, () => this.useTrick(slot, id));
	}

	private useTrick(slot: number, id: string) {
		const result = this.table.useTrick(slot);
		if (result.ok) sfx.hint();
		else sfx.nope();
		const peek = result.ok && TRICKS[id]?.effect.kind === 'peek';
		this.toast(result.text, peek ? 5000 : TOAST_MS);
		this.say(result.text);
		this.refresh();
		this.scheduleStuck();
	}

	private cashOut() {
		if (!this.table.canCashOut()) return;
		this.cancelHold();
		this.hooks.end('cashout');
	}

	finish() {
		if (!this.session.canFinish()) return;
		this.cancelHold();
		this.session.finish();
		this.refresh();
		this.say('Finishing the table.');
	}

	// ---------- changes on the table ----------

	private onChange(change: Change) {
		this.board.held = null;
		this.board.targets.clear();
		if (this.board.focus) this.board.focus.index = this.topCardIndex(this.board.focus.pile);
		this.board.animateLayout();
		if (change.kind === 'undo') this.markUpgrades();
		this.playSound(change);
		this.refresh();
		this.scheduleStuck();
	}

	private playSound(change: Change) {
		if (change.kind === 'stock') {
			if (change.stock === 'redeal') sfx.redeal();
			else sfx.draw();
		} else if (change.kind === 'undo') sfx.undo();
		else if (change.home) sfx.home(Math.max(1, ...change.moved.map((id) => this.table.rules.card(id).rank)));
		else if (change.moved.length) sfx.place();
		if (change.flipped) sfx.flip();
	}

	private onEvent(event: TableEvent) {
		if (event.type === 'cash') this.onCash(event.value, event.coins, event.cards);
		else if (event.type === 'home') this.onHome(event.card, event.result);
		else this.onClear();
	}

	private onCash(value: number, coins: number, cards: number) {
		window.setTimeout(() => sfx.klonk(cards), 60);
		this.pop(`+${value}`, 'score');
		bump(this.hud.score);
		if (coins) {
			this.pop(`+${plural(coins, 'Coin')}`, 'coins');
			window.setTimeout(() => sfx.coins(coins), 260);
		}
		this.say(`Streak cashed in: ${value} points.`);
	}

	private onHome(card: number, result: HomeResult) {
		bump(this.hud.streak);
		this.homePop(card, result.points);
		const label = this.table.rules.cardLabel(card);
		if (result.coins) {
			this.pop(`+${plural(result.coins, 'Coin')}`, 'coins');
			window.setTimeout(() => sfx.coins(result.coins), 160);
		}
		if (result.lucky) this.toast(`Lucky ${label}: +${luckyMult()} mult!`);
		if (result.glassBroke) {
			window.setTimeout(() => sfx.crack(), 200);
			this.toast(`The Glass ${label} broke. It is a plain card now.`);
			this.markUpgrades();
		}
	}

	private onClear() {
		this.pop('Clear!', 'clear');
		bump(this.hud.streak);
	}

	/** Over the foundation: the points a card added, and the streak's mult now. */
	private homePop(card: number, points: number) {
		const at = this.board.locate(card);
		if (!at) return;
		const rect = this.board.topRect(at.pile);
		const el = document.createElement('span');
		el.className = 'home-pop';
		el.innerHTML = `<b>+${points}</b><i>×${streakMult(this.table.progress.streak)}</i>`;
		el.style.left = `${rect.x + rect.w / 2}px`;
		el.style.top = `${rect.y}px`;
		this.board.table.append(el);
		window.setTimeout(() => el.remove(), 1100);
	}

	/** A number that floats up from the streak bar and fades. */
	private pop(text: string, kind: 'score' | 'coins' | 'clear') {
		const el = document.createElement('span');
		el.className = `klonk-pop klonk-pop--${kind}`;
		el.textContent = text;
		this.popsEl.append(el);
		window.setTimeout(() => el.remove(), 1300);
	}

	// ---------- no moves left ----------

	private scheduleStuck() {
		clearTimeout(this.stuckTimer);
		this.stuckTimer = window.setTimeout(() => this.checkStuck(), STUCK_DELAY_MS);
	}

	private checkStuck() {
		const table = this.table;
		if (!table || table.ended || this.board.held || dialogOpen() || !table.isStuck()) return;
		noMovesLeft(
			{
				reachedTarget: table.progress.score + table.streakValue() >= table.target,
				target: table.target,
				hasTricks: table.run.tricks.length > 0,
			},
			{
				trick: () => this.toast('Tap a Trick below to use it.'),
				end: () => this.hooks.end('stuck'),
			},
		);
	}

	// ---------- GamePlaySurface ----------

	flushAutoMoves() {
		this.session.flush();
	}

	topCardIndex(pile: string): number {
		return Math.max(0, this.session.state.piles[pile].length - 1);
	}

	tryMove(move: Move): boolean {
		const text = this.session.rules.describe(this.session.state, move);
		if (!this.session.move(move)) return false;
		this.say(`Moved ${text}.`);
		return true;
	}

	drawFromStock() {
		const result = this.table.draw();
		const { pass, passes } = this.table.progress;
		if (result === 'drew') this.say('Drew from the stock.');
		else if (result === 'turned') {
			this.toast(`Pass ${pass} of ${passes}.`);
			this.say(`Turned the stock over. Pass ${pass} of ${passes}.`);
		} else {
			sfx.nope();
			this.board.shake('stock');
			if (result === 'lastPass') this.toast(`That was your last pass. ${this.table.canCashOut() ? 'Cash out, or play' : 'Play'} what is left.`);
		}
	}

	hold(card: CardRef) {
		const rules = this.session.rules;
		this.board.held = card;
		this.board.targets = new Set(rules.targets(this.session.state, card.pile, card.index));
		this.board.updateHighlights();
		sfx.pick();
		const label = rules.cardLabel(this.session.state.piles[card.pile][card.index].id);
		const count = this.board.targets.size;
		this.say(`Picked up ${label}. ${count ? `${plural(count, 'place')} it can go.` : 'No place it can go.'}`);
	}

	cancel() {
		this.cancelHold();
	}

	cancelHold() {
		if (!this.board.held) return;
		this.board.held = null;
		this.board.targets.clear();
		this.board.updateHighlights();
		this.say('Put back.');
	}

	sendHome(card: CardRef): boolean {
		const rules = this.session.rules;
		const foundation = rules.targets(this.session.state, card.pile, card.index).find((pile) => rules.kind(pile) === 'foundation');
		return foundation ? this.tryMove({ from: card.pile, index: card.index, to: foundation }) : false;
	}

	dropOn(pile: string): boolean {
		const held = this.board.held!;
		if (this.tryMove({ from: held.pile, index: held.index, to: pile })) return true;
		sfx.nope();
		this.board.shake(pile);
		this.say(`Can't go on ${this.session.rules.pileName(pile)}.`);
		return false;
	}

	// Klonk has no hidden cheats and no hint button.

	tuck(): boolean {
		return false;
	}

	longPress(): boolean {
		return false;
	}

	canLongPress(): boolean {
		return false;
	}

	clearHint() {}
}

function luckyMult(): number {
	const effect = UPGRADES.lucky?.effect;
	return effect?.kind === 'lucky' ? effect.mult : 0;
}
