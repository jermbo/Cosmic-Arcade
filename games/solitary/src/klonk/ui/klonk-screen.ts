import { sfx } from '../../audio/sfx.ts';
import { dialogOpen, openDialog, openSettings, type DialogHandle } from '../../ui/dialogs.ts';
import { icon } from '../../ui/icons.ts';
import { isStandalone } from '../../ui/pwa.ts';
import { NUMBERS } from '../data/numbers.ts';
import type { KlonkDevHost } from '../dev.ts';
import { afterClear, bossOf, goEndless, isBoss, newRun, tableName, targetFor, toShop, type RunState } from '../run.ts';
import { clearRun, getBests, loadRun, saveRun, updateBests } from '../save.ts';
import { beginTable, KlonkTable, type EndHow, type TableResult } from '../table.ts';
import { beginTutorial, TUTORIAL_SHOP, TUTORIAL_STEPS } from '../tutorial.ts';
import { curtain, type CurtainCard } from './curtain.ts';
import { KlonkView } from './klonk-view.ts';
import { ShopView } from './shop-view.ts';

export interface KlonkScreenHooks {
	toTitle(): void;
}

const esc = (text: string) => text.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);

/** How to play Klonk, short. The tutorial shows it better. */
export function klonkHowTo(onClose?: () => void, onTutorial?: () => void): DialogHandle {
	const d = openDialog({
		title: 'How to play Klonk',
		className: 'dialog--how dialog--klonk',
		onClose,
		body: `
			<p class="how__goal">Klondike with a score to beat. Reach the target to clear a table: you do not need to finish the deal. Clear ${NUMBERS.runTables} tables to win the run.</p>
			<ul class="how__list">
				<li>Send cards home to build a <b>streak</b>. Each card adds its rank in points and +1 mult. Empty a column for +5 mult.</li>
				<li>Drawing is free. You get ${NUMBERS.passesPerTable} <b>passes</b> through the stock. Turning the stock over ends the pass and cashes the streak in: points × mult.</li>
				<li>Reach the target, then <b>Cash out</b> for Coins. Each pass you do not use pays Coins. Or play on for a bigger payout, and lose it if you get stuck.</li>
				<li>Spend Coins in the <b>shop</b> between tables. Every third table is a <b>boss</b> with a twist.</li>
			</ul>
			<div class="dialog__actions">
				${onTutorial ? `<button class="btn" data-tutorial>Play the tutorial</button>` : ''}
				<button class="btn btn--primary" data-close autofocus>Got it</button>
			</div>`,
	});
	d.el.querySelector('[data-close]')!.addEventListener('click', d.close);
	d.el.querySelector('[data-tutorial]')?.addEventListener('click', () => {
		d.close();
		onTutorial?.();
	});
	return d;
}

/** Klonk: the run, its tables and its shop. */
export class KlonkScreen {
	readonly view: KlonkView;
	readonly shop: ShopView;
	run: RunState | null = null;
	private table: KlonkTable | null = null;
	private hooks: KlonkScreenHooks;
	/** Tutorial steps the player read and tapped "Got it" on. */
	private acked = new Set<number>();
	private coachAt = -1;
	/** The last cards are going home at the end of a table. */
	private sweeping = false;

	constructor(hooks: KlonkScreenHooks) {
		this.hooks = hooks;
		this.view = new KlonkView({
			pause: () => this.pause(),
			end: (how) => this.endTable(how),
			coach: (action) => this.coachAction(action),
		});
		this.view.onRefresh = () => this.updateCoach();
		this.shop = new ShopView({ pause: () => this.pause(), next: () => this.nextTable() });
	}

	get els(): HTMLElement[] {
		return [this.view.el, this.shop.el];
	}

	/** For the play-test console commands (klonk/dev.ts). */
	devHost(): KlonkDevHost {
		const live = () => (this.table && !this.table.ended ? this.table : null);
		return {
			run: () => this.run,
			table: live,
			redraw: () => {
				const run = this.run;
				if (!run) return;
				const table = live();
				if (table) {
					table.persist();
					this.showTable('instant');
				} else if (run.phase === 'shop' && run.shop) {
					saveRun(run);
					this.showShop();
				} else saveRun(run);
			},
			deal: () => {
				const run = this.run;
				if (!run) return;
				run.phase = 'table';
				run.shop = null;
				beginTable(run);
				saveRun(run);
				this.showTable('deal');
			},
			shop: () => {
				const run = this.run;
				if (!run) return;
				toShop(run);
				saveRun(run);
				this.showShop();
			},
		};
	}

	/** A fresh run. The first time, offer the tutorial. */
	startNew() {
		if (!getBests().seenHow) {
			updateBests(() => ({ seenHow: true }));
			const dialog = openDialog({
				title: 'New to Klonk?',
				className: 'dialog--klonk',
				dismissable: false,
				body: `
					<p class="dialog__lead">A short practice table shows how streaks, passes and cashing out work. It takes about a minute.</p>
					<div class="dialog__actions">
						<button class="btn" data-a="skip">Skip it</button>
						<button class="btn btn--primary" data-a="tutorial" autofocus>Play the tutorial</button>
					</div>`,
			});
			dialog.el.addEventListener('click', (e) => {
				const action = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
				if (!action) return;
				dialog.close();
				if (action === 'tutorial') this.startTutorial();
				else this.startNew();
			});
			return;
		}
		const run = newRun();
		updateBests((b) => ({ runs: b.runs + 1 }));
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
		this.acked.clear();
		this.coachAt = -1;
		this.showTable('deal', { title: 'Tutorial', sub: 'A practice table', tone: 'start' });
	}

	// ---------- the tutorial coach ----------

	private updateCoach() {
		const run = this.run;
		const table = this.table;
		if (!run?.tutorial || !table || table.ended) {
			this.coachAt = -1;
			this.view.setCoach(null);
			return;
		}
		const at = TUTORIAL_STEPS.findIndex((step, i) => (step.read ? !this.acked.has(i) : !step.done?.(table)));
		this.coachAt = at;
		const step = TUTORIAL_STEPS[at];
		if (!step) {
			this.view.setCoach(null);
			return;
		}
		this.view.setCoach({ text: step.text, read: Boolean(step.read) }, step.spot, step.hint?.(table) ?? null);
	}

	private coachAction(action: 'next' | 'skip') {
		if (action === 'skip') {
			this.leaveTutorial();
			return;
		}
		if (this.coachAt >= 0) this.acked.add(this.coachAt);
		this.view.refresh();
	}

	private leaveTutorial() {
		this.view.setCoach(null);
		this.run = null;
		this.hooks.toTitle();
	}

	private async finishTutorial() {
		const saved = loadRun();
		await curtain({ title: 'Tutorial done', tone: 'end', hold: 600 }, () => this.showShopShell());
		const dialog = openDialog({
			title: 'That is Klonk',
			className: 'dialog--klonk',
			dismissable: false,
			body: `
				<p class="dialog__lead">Streak, pass, cash out, shop. A real run has ${NUMBERS.runTables} tables, the targets climb, and every third table is a boss.</p>
				<div class="dialog__actions">
					<button class="btn" data-a="menu">Main menu</button>
					<button class="btn btn--primary" data-a="go" autofocus>${saved ? 'Back to my run' : 'Start a run'}</button>
				</div>`,
		});
		dialog.el.addEventListener('click', (e) => {
			const action = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
			if (!action) return;
			dialog.close();
			if (action === 'menu') this.leaveTutorial();
			else if (saved) this.continueRun();
			else this.startNew();
		});
	}

	/** Pick up the saved run where it stopped. */
	continueRun(): boolean {
		const run = loadRun();
		if (!run) return false;
		this.run = run;
		const back: CurtainCard = { title: 'Welcome back', sub: `Klonk · ${tableName(run)}`, tone: 'start', hold: 550 };
		if (run.phase === 'table') {
			if (!run.table) beginTable(run);
			this.showTable(run.table!.moves ? 'instant' : 'deal', back);
		} else if (run.phase === 'shop' && run.shop) void curtain(back, () => this.showShop());
		else if (run.phase === 'won') void curtain(back, () => this.showShopShell()).then(() => this.showWon());
		else {
			beginTable(run);
			this.showTable('deal', back);
		}
		return true;
	}

	stop() {
		this.persist();
		this.view.stop();
		this.table = null;
		this.view.el.hidden = true;
		this.shop.el.hidden = true;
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

	/** Show the table. With a curtain card, the curtain drops first, and the cards deal once it lifts. */
	private showTable(how: 'deal' | 'instant', card?: CurtainCard) {
		if (card) {
			const run = this.run;
			void curtain(card, () => {
				this.view.stop();
				this.table = null;
				this.view.el.hidden = true;
				this.shop.el.hidden = true;
			}).then(() => {
				if (this.run === run) this.showTable(how);
			});
			return;
		}
		const run = this.run!;
		const boss = bossOf(run);
		const fresh = run.table!.moves === 0;
		const go = () => {
			if (this.run !== run) return;
			this.table = new KlonkTable(run);
			this.shop.el.hidden = true;
			this.view.el.hidden = false;
			this.view.start(this.table, how);
			this.view.focusBoard();
		};
		if (boss && fresh && how === 'deal') {
			this.shop.el.hidden = true;
			this.view.el.hidden = true;
			const dialog = openDialog({
				title: `Boss: ${boss.name}`,
				className: 'dialog--klonk dialog--boss',
				dismissable: false,
				body: `
					<p class="boss__table">${tableName(run)} · target <b>${targetFor(run.index)}</b></p>
					<p class="dialog__lead boss__text">${esc(boss.text)}</p>
					<div class="dialog__actions"><button class="btn btn--primary" data-go autofocus>Deal</button></div>`,
			});
			dialog.el.querySelector('[data-go]')!.addEventListener('click', () => {
				dialog.close();
				go();
			});
			return;
		}
		go();
	}

	private showShopShell() {
		this.view.stop();
		this.table = null;
		this.view.el.hidden = true;
		this.shop.el.hidden = false;
	}

	private showShop() {
		this.showShopShell();
		this.shop.coach = this.run!.tutorial ? TUTORIAL_SHOP : null;
		this.shop.show(this.run!);
		this.shop.focus();
	}

	private nextTable() {
		const run = this.run;
		if (!run || run.shop?.open) return;
		if (run.tutorial) {
			this.finishTutorial();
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
		if (!run.tutorial) updateBests((b) => ({ bestStreak: Math.max(b.bestStreak, run.stats.bestStreak) }));
		if (result.cleared) {
			sfx.win();
			window.setTimeout(() => this.showCleared(result), how === 'allHome' ? 700 : 350);
		} else {
			sfx.nope();
			window.setTimeout(() => {
				void curtain(
					{ title: 'Run over', sub: `${tableName(run)} · ${result.score} of ${result.target}`, tone: 'end', hold: 1100 },
				).then(() => this.runOver(result));
			}, 350);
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
			for (let move = table.homeMove(); move && count < 52; move = table.homeMove()) {
				if (!table.session.move(move)) break;
				count++;
				await new Promise((resolve) => window.setTimeout(resolve, 230));
				if (this.table !== table) break;
			}
			await new Promise((resolve) => window.setTimeout(resolve, 250));
		} finally {
			this.sweeping = false;
			this.view.el.inert = false;
		}
		return count;
	}

	private showCleared(result: TableResult) {
		const run = this.run!;
		const pay = result.pay!;
		const line = (label: string, coins: number, note = '') =>
			`<li><span>${label}${note ? ` <small>${note}</small>` : ''}</span><b>+${coins}</b></li>`;
		const lines = [
			line(isBoss(run.index) ? 'Boss pay' : 'Base pay', pay.base),
			pay.passes ? line('Unused passes', pay.passes, `${run.table!.passes - run.table!.pass} × ${NUMBERS.coinPerPass}`) : '',
			pay.pot ? line('Pot', pay.pot, 'past the target') : '',
			pay.allHome ? line('All 52 home', pay.allHome) : '',
		].join('');
		const lost = result.how === 'stuck' ? `<p class="dialog__note">Out of moves after the target: base pay only.</p>` : '';
		const dialog = openDialog({
			title: 'Table cleared!',
			className: 'dialog--klonk dialog--cleared',
			dismissable: false,
			body: `
				<p class="cleared__score"><b>${result.score}</b> / ${result.target}</p>
				<ul class="pay">${lines}<li class="pay__total"><span>Coins</span><b>+${pay.total}</b></li></ul>
				${lost}
				<div class="dialog__actions"><button class="btn btn--primary" data-go autofocus>To the shop</button></div>`,
		});
		window.setTimeout(() => sfx.coins(pay.total), 200);
		dialog.el.querySelector('[data-go]')!.addEventListener('click', () => {
			dialog.close();
			afterClear(run);
			if (!run.tutorial) updateBests((b) => ({ bestTables: Math.max(b.bestTables, run.stats.cleared) }));
			saveRun(run);
			if (run.phase === 'won') {
				updateBests((b) => ({ wins: b.wins + 1 }));
				void curtain({ title: 'Run won!', sub: `All ${NUMBERS.runTables} tables cleared`, tone: 'start', hold: 1100 }, () =>
					this.showShopShell(),
				).then(() => this.showWon());
			} else void curtain({ title: 'Shop', sub: `${run.coins} Coins to spend`, hold: 550 }, () => this.showShop());
		});
	}

	private showWon() {
		const run = this.run!;
		const dialog = openDialog({
			title: 'You beat the run!',
			className: 'dialog--klonk dialog--won',
			dismissable: false,
			body: `
				<p class="dialog__lead">All ${NUMBERS.runTables} tables cleared. Keep going in endless mode, where the targets keep climbing, or end the run here.</p>
				${this.statsHtml()}
				<div class="dialog__actions">
					<button class="btn" data-a="end">End the run</button>
					<button class="btn btn--primary" data-a="endless" autofocus>Keep going</button>
				</div>`,
		});
		dialog.el.addEventListener('click', (e) => {
			const action = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
			if (action === 'endless') {
				dialog.close();
				goEndless(run);
				saveRun(run);
				this.showShop();
			}
			if (action === 'end') {
				dialog.close();
				clearRun();
				this.run = null;
				this.hooks.toTitle();
			}
		});
	}

	private statsHtml(): string {
		const stats = this.run!.stats;
		return `<div class="win__stats">
			<div class="win__stat"><small>Tables</small><b>${stats.cleared}</b></div>
			<div class="win__stat"><small>Best streak</small><b>${stats.bestStreak}</b></div>
			<div class="win__stat"><small>Coins</small><b>${stats.coinsEarned}</b></div>
		</div>`;
	}

	private runOver(result: TableResult | null) {
		const run = this.run!;
		if (!run.tutorial) {
			clearRun();
			updateBests((b) => ({ bestTables: Math.max(b.bestTables, run.stats.cleared) }));
		}
		const dialog = openDialog({
			title: 'Run over',
			className: 'dialog--klonk dialog--over',
			dismissable: false,
			body: `
				${result ? `<p class="cleared__score"><b>${result.score}</b> / ${result.target}</p>` : ''}
				<p class="dialog__lead">${result ? `${tableName(run)} beat you.` : 'You ended the run.'}</p>
				${this.statsHtml()}
				<div class="dialog__actions">
					<button class="btn" data-a="menu">Main menu</button>
					<button class="btn btn--primary" data-a="new" autofocus>New run</button>
				</div>`,
		});
		dialog.el.addEventListener('click', (e) => {
			const action = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
			if (action === 'menu') {
				dialog.close();
				this.run = null;
				this.hooks.toTitle();
			}
			if (action === 'new') {
				dialog.close();
				this.startNew();
			}
		});
	}

	// ---------- pause ----------

	pause() {
		const run = this.run;
		if (!run || dialogOpen()) return;
		this.view.cancelHold();
		const where = this.table ? `${tableName(run)} · ${this.table.t.score} / ${this.table.target}` : `Shop · ${tableName(run)} next`;
		const dialog = openDialog({
			title: 'Paused',
			className: 'dialog--pause',
			body: `
				<p class="pause__line"><b>Klonk</b><br>${where} · ${run.coins} Coins</p>
				<div class="menu-list">
					<button class="btn btn--primary" data-a="resume" autofocus>Resume</button>
					<button class="btn" data-a="how">How to play</button>
					<button class="btn" data-a="settings">Settings</button>
					<button class="btn" data-a="end">End this run</button>
					<button class="btn" data-a="menu">Main menu</button>
				</div>
				${isStandalone() ? '' : `<a class="btn btn--ghost btn--block" href="../">${icon('back')}<span>Back to the arcade</span></a>`}`,
			onClose: () => this.focus(),
		});
		dialog.el.addEventListener('click', (e) => {
			const action = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
			if (action === 'resume') dialog.close();
			if (action === 'how')
				klonkHowTo(undefined, () => {
					dialog.close();
					this.startTutorial();
				});
			if (action === 'settings') openSettings();
			if (action === 'menu') {
				dialog.close();
				this.hooks.toTitle();
			}
			if (action === 'end') this.confirmEnd(dialog);
		});
	}

	private confirmEnd(pause: DialogHandle) {
		const dialog = openDialog({
			title: 'End this run?',
			className: 'dialog--klonk',
			body: `
				<p class="dialog__lead">The run ends here. There is no way back.</p>
				<div class="dialog__actions">
					<button class="btn" data-a="keep" autofocus>Keep playing</button>
					<button class="btn btn--primary" data-a="end">End the run</button>
				</div>`,
		});
		dialog.el.addEventListener('click', (e) => {
			const action = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
			if (action === 'keep') dialog.close();
			if (action === 'end') {
				dialog.close();
				pause.close();
				if (this.table) {
					this.table.ended = true;
					this.table.session.won = true;
				}
				void curtain({ title: 'Run over', sub: 'You ended the run', tone: 'end', hold: 900 }).then(() => this.runOver(null));
			}
		});
	}
}
