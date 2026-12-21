import { sfx, unlockAudio } from '../../audio/sfx.ts';
import type { Move } from '../../core/types.ts';
import type { Change, Session } from '../../game/session.ts';
import { Board } from '../../ui/board.ts';
import type { CardRef } from '../../ui/card-ref.ts';
import { openDialog } from '../../ui/dialogs.ts';
import { openDeck } from './deck-view.ts';
import { GameKeyboard } from '../../ui/game-keyboard.ts';
import type { GamePlaySurface } from '../../ui/game-play.ts';
import { GamePointer } from '../../ui/game-pointer.ts';
import { icon } from '../../ui/icons.ts';
import { CHARMS } from '../data/charms.ts';
import { NUMBERS } from '../data/numbers.ts';
import { TRICKS } from '../data/tricks.ts';
import { UPGRADES } from '../data/upgrades.ts';
import { bossOf, tableName } from '../run.ts';
import { streakMult } from '../scoring.ts';
import type { EndHow, KlonkTable, TableEvent } from '../table.ts';
import type { CoachSpot } from '../tutorial.ts';
import type { Hint } from '../../core/types.ts';

/** How long a still table waits before it checks for "no moves left". */
const STUCK_DELAY_MS = 900;

export interface KlonkViewHooks {
	pause(): void;
	/** The tutorial coach: "Got it" or "Skip". */
	coach(action: 'next' | 'skip'): void;
	/** The table is over: by cash out, no moves, or all cards home. */
	end(how: EndHow): void;
}

const esc = (text: string) => text.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);

/** The Klonk table: the run's HUD on top, the cards, and the streak bar with Charms and Tricks below. */
export class KlonkView implements GamePlaySurface {
	readonly el: HTMLElement;
	readonly board: Board;
	table!: KlonkTable;
	private hooks: KlonkViewHooks;
	private stuckTimer = 0;
	private toastTimer = 0;
	private slotsKey = '';
	private stockTag: HTMLElement;
	/** Runs after each HUD refresh: the tutorial coach looks at the table here. */
	onRefresh: () => void = () => {};
	private coachHint: Hint | null = null;
	private q: {
		table: HTMLElement;
		score: HTMLElement;
		target: HTMLElement;
		fill: HTMLElement;
		pass: HTMLElement;
		passBox: HTMLElement;
		coins: HTMLElement;
		deck: HTMLElement;
		points: HTMLElement;
		mult: HTMLElement;
		streak: HTMLElement;
		flags: HTMLElement;
		charms: HTMLElement;
		tricks: HTMLElement;
		cash: HTMLButtonElement;
		finish: HTMLButtonElement;
		toast: HTMLElement;
		pops: HTMLElement;
		live: HTMLElement;
		bar: HTMLElement;
		coach: HTMLElement;
		coachText: HTMLElement;
		coachNext: HTMLButtonElement;
	};

	constructor(hooks: KlonkViewHooks) {
		this.hooks = hooks;
		this.el = document.createElement('section');
		this.el.className = 'game klonk-game';
		this.el.hidden = true;
		this.el.innerHTML = `
			<main class="board" aria-label="Card table"></main>
			<header class="hud klonk-hud">
				<button class="hud-btn hud-btn--pause" data-act="pause" aria-label="Pause (P)">${icon('pause')}<span>Menu</span></button>
				<div class="kh-goal">
					<small data-table></small>
					<b><span data-score>0</span><span class="kh-goal__of"> / <span data-target>0</span></span></b>
					<i class="kh-goal__bar" aria-hidden="true"><i data-fill></i></i>
				</div>
				<div class="kh-stat" data-pass-box><small>Pass</small><b data-pass>1/3</b></div>
				<div class="kh-stat kh-stat--coins"><small>Coins</small><b data-coins>0</b></div>
				<button class="kh-stat kh-stat--deck" data-act="deck" aria-label="Your deck"><small>Deck</small><b data-deck>0</b></button>
			</header>
			<footer class="klonk-bar">
				<div class="kb-streak" data-streak aria-live="off">
					<small>Streak <span class="kb-flags" data-flags></span></small>
					<b><span data-points>0</span><i>×</i><span data-mult>0</span></b>
				</div>
				<div class="kb-slots">
					<div class="kb-charms" aria-label="Charms"></div>
					<div class="kb-tricks" aria-label="Tricks"></div>
				</div>
				<div class="kb-actions">
					<button class="btn btn--primary kb-cash" data-act="cash" hidden>Cash out</button>
					<button class="btn kb-finish" data-act="finish" hidden>${icon('redo')}<span>Finish</span></button>
				</div>
			</footer>
			<div class="klonk-pops" aria-hidden="true"></div>
			<div class="coach" role="status" aria-live="polite" hidden>
				<p class="coach__text"></p>
				<div class="coach__actions">
					<button class="btn btn--small btn--ghost" data-coach="skip">Skip tutorial</button>
					<button class="btn btn--small btn--primary" data-coach="next">Got it</button>
				</div>
			</div>
			<div class="toast" role="status" aria-live="polite"></div>
			<div class="sr-only" aria-live="assertive" data-live></div>`;
		const query = <T extends HTMLElement>(sel: string) => this.el.querySelector<T>(sel)!;
		this.q = {
			table: query('[data-table]'),
			score: query('[data-score]'),
			target: query('[data-target]'),
			fill: query('[data-fill]'),
			pass: query('[data-pass]'),
			passBox: query('[data-pass-box]'),
			coins: query('[data-coins]'),
			deck: query('[data-deck]'),
			points: query('[data-points]'),
			mult: query('[data-mult]'),
			streak: query('[data-streak]'),
			flags: query('[data-flags]'),
			charms: query('.kb-charms'),
			tricks: query('.kb-tricks'),
			cash: query('[data-act="cash"]'),
			finish: query('[data-act="finish"]'),
			toast: query('.toast'),
			pops: query('.klonk-pops'),
			live: query('[data-live]'),
			bar: query('.klonk-bar'),
			coach: query('.coach'),
			coachText: query('.coach__text'),
			coachNext: query('[data-coach="next"]'),
		};
		this.board = new Board(query('.board'));
		this.stockTag = document.createElement('div');
		this.stockTag.className = 'stock-tag';
		this.stockTag.setAttribute('aria-hidden', 'true');
		this.stockTag.hidden = true;
		this.el.addEventListener('click', (e) => {
			const coach = (e.target as HTMLElement).closest<HTMLElement>('[data-coach]')?.dataset.coach;
			if (coach === 'next' || coach === 'skip') {
				this.hooks.coach(coach);
				return;
			}
			const target = (e.target as HTMLElement).closest<HTMLElement>('[data-act], [data-charm], [data-trick]');
			if (!target || !this.table) return;
			unlockAudio();
			const act = target.dataset.act;
			if (act === 'pause') this.hooks.pause();
			if (act === 'deck') {
				this.session.flush();
				openDeck(this.table.run, this.session.state);
			}
			if (act === 'cash') this.cashOut();
			if (act === 'finish') this.finish();
			if (target.dataset.charm) this.showCharm(target.dataset.charm);
			if (target.dataset.trick) this.showTrick(Number(target.dataset.trick));
		});
		const pointer = new GamePointer(this);
		const keyboard = new GameKeyboard(this);
		pointer.bind(this.board.el);
		keyboard.bind(this.board.el);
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
		this.board.table.append(this.stockTag);
		this.markUpgrades();
		if (how === 'deal') {
			this.board.dealIn();
			sfx.newDeal();
		} else this.board.snapToLayout();
		table.session.settingsChanged(how === 'deal' ? 1000 : 200);
		this.slotsKey = '';
		this.refresh();
		if (table.t.moves === 0 && !table.run.tutorial) {
			window.setTimeout(() => {
				if (this.table === table) this.toast(`Reach ${table.target} to clear. You do not need to finish the deal.`, 4200);
			}, how === 'deal' ? 1200 : 300);
		}
		const boss = bossOf(table.run);
		this.say(`${tableName(table.run)}. Target ${table.target}.${boss ? ` Boss: ${boss.name}. ${boss.text}` : ''}`);
		this.scheduleStuck();
	}

	stop() {
		clearTimeout(this.stuckTimer);
		this.table?.dispose();
	}

	focusBoard() {
		this.board.slot('t0').focus({ preventScroll: true });
	}

	// ---------- the HUD ----------

	refresh() {
		const table = this.table;
		const t = table.t;
		const run = table.run;
		const boss = bossOf(run);
		const set = (el: HTMLElement, text: string) => {
			if (el.textContent !== text) el.textContent = text;
		};
		set(this.q.table, `${tableName(run)}${boss ? ` · Boss: ${boss.name}` : ''}`);
		const live = table.streakValue();
		set(this.q.score, String(t.score));
		set(this.q.target, String(table.target));
		this.q.fill.style.transform = `scaleX(${Math.min(1, t.score / table.target)})`;
		this.q.fill.parentElement!.style.setProperty('--live', String(Math.min(1, (t.score + live) / table.target)));
		set(this.q.pass, `${Math.min(t.pass, t.passes)}/${t.passes}`);
		this.q.passBox.classList.toggle('is-low', table.passesLeft === 0);
		set(this.q.coins, String(run.coins));
		set(this.q.deck, `${Object.keys(run.upgrades).length}★`);
		set(this.q.points, String(t.streak.points));
		set(this.q.mult, String(streakMult(t.streak)));
		this.q.streak.classList.toggle('is-live', t.streak.cards > 0);
		const flags = [t.hold && 'Hold', t.carry > 0 && 'Second Wind', t.anyColor && 'Any Color'].filter(Boolean).join(' · ');
		set(this.q.flags, flags ? `· ${flags}` : '');
		this.q.cash.hidden = !table.canCashOut();
		this.q.finish.hidden = !this.session.canFinish() || table.ended;
		this.renderSlots();
		this.placeStockTag();
		this.onRefresh();
	}

	/** On the empty stock: what a tap does now. Turn over (and cash in), or nothing: the last pass. */
	private placeStockTag() {
		const table = this.table;
		const tag = this.stockTag;
		const piles = this.session.state.piles;
		const layout = this.board.layout;
		let html = '';
		if (!table.ended && piles.stock.length === 0) {
			if (table.canTurnOver()) {
				const live = table.streakValue();
				html = `<b>Turn over</b><small>ends pass ${table.t.pass}</small>${live ? `<small class="stock-tag__cash">+${live}</small>` : ''}`;
			} else if (piles.waste.length || table.passesLeft === 0) html = `<b>Last pass</b><small>no turnover</small>`;
		}
		tag.hidden = !html;
		if (!html || !layout) return;
		if (tag.innerHTML !== html) tag.innerHTML = html;
		const at = layout.piles.stock;
		tag.style.transform = `translate(${at.x}px, ${at.y}px)`;
		tag.classList.toggle('is-last', !table.canTurnOver());
	}

	/** The tutorial's bubble, its spotlight on part of the HUD, and the card or stock to light up. */
	setCoach(step: { text: string; read: boolean } | null, spot: CoachSpot = null, hint: Hint | null = null) {
		const coach = this.q.coach;
		coach.hidden = !step;
		if (step) {
			if (this.q.coachText.textContent !== step.text) {
				this.q.coachText.textContent = step.text;
				this.bump(coach);
				this.say(step.text);
			}
			this.q.coachNext.hidden = !step.read;
			coach.style.bottom = `${this.q.bar.offsetHeight + 10}px`;
		}
		const spots: Record<Exclude<CoachSpot, null>, HTMLElement> = {
			score: this.q.score.closest('.kh-goal')!,
			streak: this.q.streak,
			passes: this.q.passBox,
			cash: this.q.cash,
		};
		for (const [name, el] of Object.entries(spots)) el.classList.toggle('is-spot', Boolean(step) && name === spot);
		const same = JSON.stringify(hint) === JSON.stringify(this.coachHint);
		this.coachHint = hint;
		if (!same || this.board.hint !== hint) {
			this.board.hint = hint;
			this.board.updateHighlights();
		}
	}

	private renderSlots() {
		const run = this.table.run;
		const muzzled = this.table.t.muzzled;
		const key = `${run.charms.join()}|${run.tricks.join()}|${muzzled}`;
		if (key === this.slotsKey) return;
		this.slotsKey = key;
		const charms: string[] = [];
		for (let i = 0; i < NUMBERS.charmSlots; i++) {
			const id = run.charms[i];
			const charm = id ? CHARMS[id] : null;
			charms.push(
				charm
					? `<button class="kb-chip kb-chip--${charm.rarity}${id === muzzled ? ' is-muzzled' : ''}" data-charm="${id}" aria-label="Charm: ${esc(charm.name)}">${esc(charm.name)}</button>`
					: `<span class="kb-chip kb-chip--empty" aria-hidden="true"></span>`,
			);
		}
		this.q.charms.innerHTML = charms.join('');
		const tricks: string[] = [];
		for (let i = 0; i < NUMBERS.trickSlots; i++) {
			const id = run.tricks[i];
			const trick = id ? TRICKS[id] : null;
			tricks.push(
				trick
					? `<button class="kb-trick" data-trick="${i}" aria-label="Trick: ${esc(trick.name)}">${esc(trick.name)}</button>`
					: `<span class="kb-trick kb-trick--empty" aria-hidden="true">Trick</span>`,
			);
		}
		this.q.tricks.innerHTML = tricks.join('');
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

	// ---------- table events ----------

	private onChange(change: Change) {
		this.board.held = null;
		this.board.targets.clear();
		if (this.board.focus) this.board.focus.index = this.topCardIndex(this.board.focus.pile);
		this.board.animateLayout();
		if (change.kind === 'undo') this.markUpgrades();
		if (change.kind === 'stock') {
			if (change.stock === 'redeal') sfx.redeal();
			else sfx.draw();
		} else if (change.kind === 'undo') sfx.undo();
		else if (change.home) {
			let rank = 1;
			for (const id of change.moved) rank = Math.max(rank, this.table.rules.card(id).rank);
			sfx.home(rank);
		} else if (change.moved.length) sfx.place();
		if (change.flipped) sfx.flip();
		this.refresh();
		this.scheduleStuck();
	}

	private onEvent(event: TableEvent) {
		const rules = this.table.rules;
		if (event.type === 'cash') {
			window.setTimeout(() => sfx.klonk(event.cards), 60);
			this.pop(`+${event.value}`, 'score');
			this.bump(this.q.score);
			if (event.coins) {
				this.pop(`+${event.coins} Coin${event.coins > 1 ? 's' : ''}`, 'coins');
				window.setTimeout(() => sfx.coins(event.coins), 260);
			}
			this.say(`Streak cashed in: ${event.value} points.`);
		} else if (event.type === 'clear') {
			this.pop('Clear!', 'clear');
			this.bump(this.q.streak);
		} else if (event.type === 'home') {
			this.bump(this.q.streak);
			this.homePop(event.card, event.result.points);
			const label = rules.cardLabel(event.card);
			if (event.result.coins) {
				this.pop(`+${event.result.coins} Coins`, 'coins');
				window.setTimeout(() => sfx.coins(event.result.coins), 160);
			}
			if (event.result.lucky) this.toast(`Lucky ${label}: +${this.luckyMult()} mult!`);
			if (event.result.glassBroke) {
				window.setTimeout(() => sfx.crack(), 200);
				this.toast(`The Glass ${label} broke. It is a plain card now.`);
				this.markUpgrades();
			}
		}
	}

	/** Over the foundation: the points a card added, and the streak's mult now. */
	private homePop(card: number, points: number) {
		const at = this.board.locate(card);
		if (!at) return;
		const rect = this.board.topRect(at.pile);
		const el = document.createElement('span');
		el.className = 'home-pop';
		el.innerHTML = `<b>+${points}</b><i>×${streakMult(this.table.t.streak)}</i>`;
		el.style.left = `${rect.x + rect.w / 2}px`;
		el.style.top = `${rect.y}px`;
		this.board.table.append(el);
		window.setTimeout(() => el.remove(), 1100);
	}

	private luckyMult(): number {
		const effect = UPGRADES.lucky?.effect;
		return effect?.kind === 'lucky' ? effect.mult : 0;
	}

	private bump(el: HTMLElement) {
		el.classList.remove('is-bump');
		void el.offsetWidth;
		el.classList.add('is-bump');
	}

	/** A number that floats up from the streak bar and fades. */
	private pop(text: string, kind: 'score' | 'coins' | 'clear') {
		const el = document.createElement('span');
		el.className = `klonk-pop klonk-pop--${kind}`;
		el.textContent = text;
		this.q.pops.append(el);
		window.setTimeout(() => el.remove(), 1300);
	}

	private scheduleStuck() {
		clearTimeout(this.stuckTimer);
		this.stuckTimer = window.setTimeout(() => this.checkStuck(), STUCK_DELAY_MS);
	}

	private checkStuck() {
		const table = this.table;
		if (!table || table.ended || this.board.held || document.querySelector('dialog[open]')) return;
		if (!table.isStuck()) return;
		const tricks = table.run.tricks;
		const reached = table.t.score + table.streakValue() >= table.target;
		const dialog = openDialog({
			title: 'No moves left',
			className: 'dialog--klonk',
			dismissable: false,
			body: `
				<p class="dialog__lead">${
					reached
						? 'You passed the target, but the table is out of moves. It pays the base pay only.'
						: `The table is out of moves, and the score is short of ${table.target}. This ends the run.`
				}</p>
				${tricks.length ? `<p class="dialog__note">A Trick might still help.</p>` : ''}
				<div class="dialog__actions">
					${tricks.length ? `<button class="btn" data-a="trick">Use a Trick</button>` : ''}
					<button class="btn btn--primary" data-a="end" autofocus>End the table</button>
				</div>`,
		});
		dialog.el.addEventListener('click', (e) => {
			const action = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
			if (action === 'trick') {
				dialog.close();
				this.toast('Tap a Trick below to use it.');
			}
			if (action === 'end') {
				dialog.close();
				this.hooks.end('stuck');
			}
		});
	}

	// ---------- actions ----------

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

	private showCharm(id: string) {
		const charm = CHARMS[id];
		if (!charm) return;
		const muzzled = this.table.t.muzzled === id;
		const dialog = openDialog({
			title: charm.name,
			className: 'dialog--klonk dialog--item',
			body: `
				<p class="item__tag item__tag--${charm.rarity}">Charm · ${charm.rarity}</p>
				<p class="dialog__lead">${esc(charm.text)}</p>
				${muzzled ? `<p class="dialog__note">The Muzzle boss turned this Charm off for this table.</p>` : ''}
				<div class="dialog__actions"><button class="btn btn--primary" data-close autofocus>OK</button></div>`,
		});
		dialog.el.querySelector('[data-close]')!.addEventListener('click', dialog.close);
	}

	private showTrick(slot: number) {
		const id = this.table.run.tricks[slot];
		const trick = id ? TRICKS[id] : null;
		if (!trick || this.table.ended) return;
		this.cancelHold();
		const dialog = openDialog({
			title: trick.name,
			className: 'dialog--klonk dialog--item',
			body: `
				<p class="item__tag item__tag--${trick.rarity}">Trick · one use</p>
				<p class="dialog__lead">${esc(trick.text)}</p>
				<div class="dialog__actions">
					<button class="btn" data-a="keep">Keep it</button>
					<button class="btn btn--primary" data-a="use" autofocus>Use it</button>
				</div>`,
		});
		dialog.el.addEventListener('click', (e) => {
			const action = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
			if (action === 'keep') dialog.close();
			if (action === 'use') {
				dialog.close();
				const result = this.table.useTrick(slot);
				if (result.ok) sfx.hint();
				else sfx.nope();
				this.toast(result.text, result.ok && trick.effect.kind === 'peek' ? 5000 : 2600);
				this.say(result.text);
				this.refresh();
				this.scheduleStuck();
			}
		});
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
		if (this.session.move(move)) {
			this.say(`Moved ${text}.`);
			return true;
		}
		return false;
	}

	drawFromStock() {
		const result = this.table.draw();
		if (result === 'lastPass') {
			sfx.nope();
			this.board.shake('stock');
			this.toast(this.table.canCashOut() ? 'That was your last pass. Cash out, or play what is left.' : 'That was your last pass. Play what is left.');
		} else if (result === 'empty') {
			sfx.nope();
			this.board.shake('stock');
		} else if (result === 'turned') {
			const t = this.table.t;
			this.toast(`Pass ${t.pass} of ${t.passes}.`);
			this.say(`Turned the stock over. Pass ${t.pass} of ${t.passes}.`);
		} else this.say('Drew from the stock.');
	}

	hold(card: CardRef) {
		this.board.held = card;
		this.board.targets = new Set(this.session.rules.targets(this.session.state, card.pile, card.index));
		this.board.updateHighlights();
		sfx.pick();
		const label = this.session.rules.cardLabel(this.session.state.piles[card.pile][card.index].id);
		const count = this.board.targets.size;
		this.say(`Picked up ${label}. ${count ? `${count} place${count > 1 ? 's' : ''} it can go.` : 'No place it can go.'}`);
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
		const ok = this.tryMove({ from: held.pile, index: held.index, to: pile });
		if (!ok) {
			sfx.nope();
			this.board.shake(pile);
			this.say(`Can't go on ${this.session.rules.pileName(pile)}.`);
		}
		return ok;
	}

	/** Klonk has no hidden cheats. */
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

	toast(text: string, ms = 2600) {
		const toast = this.q.toast;
		toast.textContent = text;
		toast.classList.add('is-on');
		clearTimeout(this.toastTimer);
		this.toastTimer = window.setTimeout(() => toast.classList.remove('is-on'), ms);
	}

	say(text: string) {
		this.q.live.textContent = '';
		window.setTimeout(() => (this.q.live.textContent = text), 30);
	}
}
