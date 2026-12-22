import { sfx } from '../../audio/sfx.ts';
import { dialogOpen, openSettings, type DialogHandle } from '../../ui/dialogs.ts';
import { NUMBERS } from '../data/numbers.ts';
import type { KlonkDevHost } from '../dev.ts';
import { afterClear, bossOf, goEndless, isBoss, newRun, tableName, targetFor, toShop, type RunState } from '../run.ts';
import { clearRun, getBests, loadRun, saveRun, updateBests } from '../save.ts';
import { beginTable, KlonkTable, type EndHow, type TableResult } from '../table.ts';
import { beginTutorial, TUTORIAL_SHOP } from '../tutorial.ts';
import { curtain, type CurtainCard } from './curtain.ts';
import { esc, wait } from './html.ts';
import * as dialogs from './klonk-dialogs.ts';
import { KlonkView } from './klonk-view.ts';
import { ShopView } from './shop-view.ts';
import { TutorialCoach } from './tutorial-coach.ts';

export interface KlonkScreenHooks {
	toTitle(): void;
}

/** The pause between the last card home and the cash-in, so the player sees the table settle. */
const SETTLE_MS = 350;
/** All 52 home: a longer pause, for the cards to land. */
const ALL_HOME_SETTLE_MS = 700;
/** The gap between cards that go home at the end of a table. */
const SWEEP_STEP_MS = 230;

/** Klonk's flow: a run moves from table to shop to table, with curtains and dialogs between. */
export class KlonkScreen {
	readonly view: KlonkView;
	readonly shop: ShopView;
	run: RunState | null = null;
	private table: KlonkTable | null = null;
	private hooks: KlonkScreenHooks;
	private coach = new TutorialCoach();
	/** The last cards are going home at the end of a table. */
	private sweeping = false;

	constructor(hooks: KlonkScreenHooks) {
		this.hooks = hooks;
		this.view = new KlonkView({
			pause: () => this.pause(),
			end: (how) => void this.endTable(how),
			coach: (action) => this.coachAction(action),
		});
		this.view.onRefresh = () => this.updateCoach();
		this.shop = new ShopView({ pause: () => this.pause(), next: () => this.nextTable() });
	}

	get els(): HTMLElement[] {
		return [this.view.el, this.shop.el];
	}

	// ---------- starting and stopping ----------

	/** A fresh run. The first time, offer the tutorial. */
	startNew() {
		if (!getBests().seenHow) {
			updateBests(() => ({ seenHow: true }));
			dialogs.offerTutorial({ tutorial: () => this.startTutorial(), skip: () => this.startNew() });
			return;
		}
		const run = newRun();
		updateBests((bests) => ({ runs: bests.runs + 1 }));
		this.run = run;
		beginTable(run);
		saveRun(run);
		this.showTable('deal', { title: 'New run', sub: `${tableName(run)} · target ${targetFor(run.index)}`, tone: 'start' });
	}

	/** The tutorial: a rigged table with a coach, then a look at the shop. A real run stays saved. */
	startTutorial() {
		this.persist();
		const run = newRun();
		beginTutorial(run);
		this.run = run;
		this.coach.reset();
		this.showTable('deal', { title: 'Tutorial', sub: 'A practice table', tone: 'start' });
	}

	/** Pick up the saved run where it stopped. */
	continueRun(): boolean {
		const run = loadRun();
		if (!run) return false;
		this.run = run;
		const back: CurtainCard = { title: 'Welcome back', sub: `Klonk · ${tableName(run)}`, tone: 'start', hold: 550 };
		if (run.phase === 'shop' && run.shop) void curtain(back, () => this.showShop());
		else if (run.phase === 'won') void curtain(back, () => this.showOnly('shop')).then(() => this.showWon());
		else {
			if (!run.table) beginTable(run);
			this.showTable(run.table!.moves ? 'instant' : 'deal', back);
		}
		return true;
	}

	stop() {
		this.persist();
		this.showOnly('none');
	}

	persist() {
		if (this.table && !this.table.ended) this.table.persist();
		else if (this.run && !this.table) saveRun(this.run);
	}

	focus() {
		if (!this.view.el.hidden) this.view.focusBoard();
		else this.shop.focus();
	}

	// ---------- screens ----------

	/** Show the table screen, the shop screen, or neither. Leaving the table stops it. */
	private showOnly(screen: 'table' | 'shop' | 'none') {
		if (screen !== 'table') {
			this.view.stop();
			this.table = null;
		}
		this.view.el.hidden = screen !== 'table';
		this.shop.el.hidden = screen !== 'shop';
	}

	/** Show the table. With a curtain card, the curtain drops first, and the cards deal once it lifts. */
	private showTable(how: 'deal' | 'instant', card?: CurtainCard) {
		const run = this.run!;
		if (card) {
			void curtain(card, () => this.showOnly('none')).then(() => {
				if (this.run === run) this.showTable(how);
			});
			return;
		}
		const boss = bossOf(run);
		const deal = () => {
			if (this.run === run) this.dealTable(how);
		};
		if (boss && how === 'deal' && run.table!.moves === 0) {
			this.showOnly('none');
			dialogs.bossIntro(boss, `${tableName(run)} · target <b>${targetFor(run.index)}</b>`, deal);
		} else deal();
	}

	private dealTable(how: 'deal' | 'instant') {
		this.table = new KlonkTable(this.run!);
		this.showOnly('table');
		this.view.start(this.table, how);
		this.view.focusBoard();
	}

	private showShop() {
		const run = this.run!;
		this.showOnly('shop');
		this.shop.coach = run.tutorial ? TUTORIAL_SHOP : null;
		this.shop.show(run);
		this.shop.focus();
	}

	private nextTable() {
		const run = this.run;
		if (!run || run.shop?.open) return;
		if (run.tutorial) {
			void this.finishTutorial();
			return;
		}
		beginTable(run);
		saveRun(run);
		const boss = bossOf(run);
		this.showTable('deal', {
			title: tableName(run),
			sub: boss ? `Boss: ${esc(boss.name)}` : `Target ${targetFor(run.index)}`,
			tone: boss ? 'end' : 'plain',
		});
	}

	// ---------- the tutorial ----------

	private updateCoach() {
		const table = this.table;
		const live = this.run?.tutorial && table && !table.ended;
		this.view.setCoach(live ? this.coach.stepFor(table) : null);
	}

	private coachAction(action: 'next' | 'skip') {
		if (action === 'skip') {
			this.leaveTutorial();
			return;
		}
		this.coach.ack();
		this.view.refresh();
	}

	private leaveTutorial() {
		this.view.setCoach(null);
		this.run = null;
		this.hooks.toTitle();
	}

	private async finishTutorial() {
		const saved = loadRun();
		await curtain({ title: 'Tutorial done', tone: 'end', hold: 600 }, () => this.showOnly('shop'));
		dialogs.tutorialDone(Boolean(saved), {
			menu: () => this.leaveTutorial(),
			go: () => (saved ? this.continueRun() : this.startNew()),
		});
	}

	// ---------- the end of a table ----------

	/** The table ends: first send home every card that can go straight home, then cash in and pay. */
	private async endTable(how: EndHow) {
		const table = this.table;
		const run = this.run;
		if (!table || !run || table.ended || this.sweeping) return;
		this.view.cancelHold();
		const swept = await this.sweepHome(table);
		if (this.table !== table || table.ended) return;
		if (swept && table.rules.isWon(table.session.state)) how = 'allHome';
		const result = table.end(how);
		this.view.refresh();
		if (!run.tutorial) updateBests((bests) => ({ bestStreak: Math.max(bests.bestStreak, run.stats.bestStreak) }));
		if (result.cleared) {
			sfx.win();
			await wait(how === 'allHome' ? ALL_HOME_SETTLE_MS : SETTLE_MS);
			this.showCleared(result);
		} else {
			sfx.nope();
			await wait(SETTLE_MS);
			await curtain({ title: 'Run over', sub: `${tableName(run)} · ${result.score} of ${result.target}`, tone: 'end', hold: 1100 });
			this.runOver(result);
		}
	}

	/** Play the last cards home, one at a time, with no input. Returns how many went. */
	private async sweepHome(table: KlonkTable): Promise<number> {
		if (!table.homeMove()) return 0;
		this.sweeping = true;
		this.view.el.inert = true;
		this.view.toast('Sending the last cards home');
		let count = 0;
		try {
			for (let move = table.homeMove(); move && this.table === table; move = table.homeMove()) {
				if (!table.session.move(move)) break;
				count++;
				await wait(SWEEP_STEP_MS);
			}
			await wait(SETTLE_MS);
		} finally {
			this.sweeping = false;
			this.view.el.inert = false;
		}
		return count;
	}

	private showCleared(result: TableResult) {
		const run = this.run!;
		const unusedPasses = run.table!.passes - run.table!.pass;
		window.setTimeout(() => sfx.coins(result.pay!.total), 200);
		dialogs.tableCleared(result, unusedPasses, isBoss(run.index), () => this.leaveClearedTable());
	}

	private leaveClearedTable() {
		const run = this.run!;
		afterClear(run);
		if (!run.tutorial) updateBests((bests) => ({ bestTables: Math.max(bests.bestTables, run.stats.cleared) }));
		saveRun(run);
		if (run.phase !== 'won') {
			void curtain({ title: 'Shop', sub: `${run.coins} Coins to spend`, hold: 550 }, () => this.showShop());
			return;
		}
		updateBests((bests) => ({ wins: bests.wins + 1 }));
		const card: CurtainCard = { title: 'Run won!', sub: `All ${NUMBERS.runTables} tables cleared`, tone: 'start', hold: 1100 };
		void curtain(card, () => this.showOnly('shop')).then(() => this.showWon());
	}

	private showWon() {
		const run = this.run!;
		dialogs.runWon(run, {
			endless: () => {
				goEndless(run);
				saveRun(run);
				this.showShop();
			},
			end: () => {
				clearRun();
				this.run = null;
				this.hooks.toTitle();
			},
		});
	}

	/** The run is lost. `result` is null when the player ended it from the menu. */
	private runOver(result: TableResult | null) {
		const run = this.run!;
		if (!run.tutorial) {
			clearRun();
			updateBests((bests) => ({ bestTables: Math.max(bests.bestTables, run.stats.cleared) }));
		}
		dialogs.runOver(run, result, tableName(run), {
			menu: () => {
				this.run = null;
				this.hooks.toTitle();
			},
			again: () => this.startNew(),
		});
	}

	// ---------- pause ----------

	pause() {
		const run = this.run;
		if (!run || dialogOpen()) return;
		this.view.cancelHold();
		const where = this.table ? `${tableName(run)} · ${this.table.progress.score} / ${this.table.target}` : `Shop · ${tableName(run)} next`;
		const menu: DialogHandle = dialogs.pauseMenu(
			`${where} · ${run.coins} Coins`,
			{
				how: () =>
					dialogs.klonkHowTo(undefined, () => {
						menu.close();
						this.startTutorial();
					}),
				settings: () => openSettings(),
				end: () =>
					dialogs.confirmEndRun(() => {
						menu.close();
						void this.endRun();
					}),
				menu: () => this.hooks.toTitle(),
			},
			() => this.focus(),
		);
	}

	/** The player ended the run from the menu. */
	private async endRun() {
		this.table?.abandon();
		await curtain({ title: 'Run over', sub: 'You ended the run', tone: 'end', hold: 900 });
		this.runOver(null);
	}

	// ---------- play-test commands ----------

	/** For the play-test console commands (klonk/dev.ts). */
	devHost(): KlonkDevHost {
		const live = () => (this.table && !this.table.ended ? this.table : null);
		const withRun = (fn: (run: RunState) => void) => () => {
			if (this.run) fn(this.run);
		};
		return {
			run: () => this.run,
			table: live,
			redraw: withRun((run) => {
				const table = live();
				if (table) table.persist();
				else saveRun(run);
				if (table) this.showTable('instant');
				else if (run.phase === 'shop' && run.shop) this.showShop();
			}),
			deal: withRun((run) => {
				beginTable(run);
				saveRun(run);
				this.showTable('deal');
			}),
			shop: withRun((run) => {
				toShop(run);
				saveRun(run);
				this.showShop();
			}),
		};
	}
}
