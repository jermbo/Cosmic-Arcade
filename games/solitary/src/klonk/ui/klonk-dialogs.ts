import type { DialogHandle } from '../../ui/dialogs.ts';
import { icon } from '../../ui/icons.ts';
import { isStandalone } from '../../ui/pwa.ts';
import type { BossDef } from '../data/bosses.ts';
import { NUMBERS } from '../data/numbers.ts';
import type { RunState } from '../run.ts';
import type { TableResult } from '../table.ts';
import { actionDialog, esc } from './html.ts';

// The dialogs of a Klonk run. Each one only shows and asks: the caller passes what to do for each answer.

/** How to play Klonk, short. The tutorial shows it better. */
export function klonkHowTo(onClose?: () => void, onTutorial?: () => void): DialogHandle {
	return actionDialog(
		{
			title: 'How to play Klonk',
			className: 'dialog--how dialog--klonk',
			onClose,
			body: `
				<p class="how__goal">Klondike with a score to beat. Reach the target to clear a table: you do not need to finish the deal. Clear ${NUMBERS.runTables} tables to win the run.</p>
				<ul class="how__list">
					<li>Send cards home to build a <b>streak</b>. Each card adds its rank in points and +1 mult. Empty a column for +${NUMBERS.clearMult} mult.</li>
					<li>Drawing is free. You get ${NUMBERS.passesPerTable} <b>passes</b> through the stock. Turning the stock over ends the pass and cashes the streak in: points × mult.</li>
					<li>Reach the target, then <b>Cash out</b> for Coins. Each pass you do not use pays Coins. Or play on for a bigger payout, and lose it if you get stuck.</li>
					<li>Spend Coins in the <b>shop</b> between tables. Every third table is a <b>boss</b> with a twist.</li>
				</ul>`,
			actions: [
				...(onTutorial ? [{ id: 'tutorial', label: 'Play the tutorial' }] : []),
				{ id: 'close', label: 'Got it', primary: true },
			],
		},
		{ tutorial: () => onTutorial?.() },
	);
}

export function offerTutorial(handlers: { tutorial(): void; skip(): void }) {
	actionDialog(
		{
			title: 'New to Klonk?',
			dismissable: false,
			body: `<p class="dialog__lead">A short practice table shows how streaks, passes and cashing out work. It takes about a minute.</p>`,
			actions: [
				{ id: 'skip', label: 'Skip it' },
				{ id: 'tutorial', label: 'Play the tutorial', primary: true },
			],
		},
		handlers,
	);
}

export function tutorialDone(hasSavedRun: boolean, handlers: { menu(): void; go(): void }) {
	actionDialog(
		{
			title: 'That is Klonk',
			dismissable: false,
			body: `<p class="dialog__lead">Streak, pass, cash out, shop. A real run has ${NUMBERS.runTables} tables, the targets climb, and every third table is a boss.</p>`,
			actions: [
				{ id: 'menu', label: 'Main menu' },
				{ id: 'go', label: hasSavedRun ? 'Back to my run' : 'Start a run', primary: true },
			],
		},
		handlers,
	);
}

export function bossIntro(boss: BossDef, tableLine: string, onDeal: () => void) {
	actionDialog(
		{
			title: `Boss: ${esc(boss.name)}`,
			className: 'dialog--klonk dialog--boss',
			dismissable: false,
			body: `
				<p class="boss__table">${tableLine}</p>
				<p class="dialog__lead boss__text">${esc(boss.text)}</p>`,
			actions: [{ id: 'deal', label: 'Deal', primary: true }],
		},
		{ deal: onDeal },
	);
}

/** The pay list of a cleared table, line by line. */
function payLines(result: TableResult, unusedPasses: number, bossTable: boolean): string {
	const pay = result.pay!;
	const line = (label: string, coins: number, note = '') =>
		`<li><span>${label}${note ? ` <small>${note}</small>` : ''}</span><b>+${coins}</b></li>`;
	return [
		line(bossTable ? 'Boss pay' : 'Base pay', pay.base),
		pay.passes ? line('Unused passes', pay.passes, `${unusedPasses} × ${NUMBERS.coinPerPass}`) : '',
		pay.pot ? line('Pot', pay.pot, 'past the target') : '',
		pay.allHome ? line('All 52 home', pay.allHome) : '',
		`<li class="pay__total"><span>Coins</span><b>+${pay.total}</b></li>`,
	].join('');
}

export function tableCleared(result: TableResult, unusedPasses: number, bossTable: boolean, onNext: () => void) {
	const stuckNote = result.how === 'stuck' ? `<p class="dialog__note">Out of moves after the target: base pay only.</p>` : '';
	actionDialog(
		{
			title: 'Table cleared!',
			className: 'dialog--klonk dialog--cleared',
			dismissable: false,
			body: `
				<p class="cleared__score"><b>${result.score}</b> / ${result.target}</p>
				<ul class="pay">${payLines(result, unusedPasses, bossTable)}</ul>
				${stuckNote}`,
			actions: [{ id: 'next', label: 'To the shop', primary: true }],
		},
		{ next: onNext },
	);
}

function statsHtml(run: RunState): string {
	const stats = run.stats;
	return `<div class="win__stats">
		<div class="win__stat"><small>Tables</small><b>${stats.cleared}</b></div>
		<div class="win__stat"><small>Best streak</small><b>${stats.bestStreak}</b></div>
		<div class="win__stat"><small>Coins</small><b>${stats.coinsEarned}</b></div>
	</div>`;
}

export function runWon(run: RunState, handlers: { endless(): void; end(): void }) {
	actionDialog(
		{
			title: 'You beat the run!',
			className: 'dialog--klonk dialog--won',
			dismissable: false,
			body: `
				<p class="dialog__lead">All ${NUMBERS.runTables} tables cleared. Keep going in endless mode, where the targets keep climbing, or end the run here.</p>
				${statsHtml(run)}`,
			actions: [
				{ id: 'end', label: 'End the run' },
				{ id: 'endless', label: 'Keep going', primary: true },
			],
		},
		handlers,
	);
}

/** The run is lost. `result` is null when the player ended it from the menu. */
export function runOver(run: RunState, result: TableResult | null, tableTitle: string, handlers: { menu(): void; again(): void }) {
	const score = result ? `<p class="cleared__score"><b>${result.score}</b> / ${result.target}</p>` : '';
	actionDialog(
		{
			title: 'Run over',
			className: 'dialog--klonk dialog--over',
			dismissable: false,
			body: `
				${score}
				<p class="dialog__lead">${result ? `${tableTitle} beat you.` : 'You ended the run.'}</p>
				${statsHtml(run)}`,
			actions: [
				{ id: 'menu', label: 'Main menu' },
				{ id: 'again', label: 'New run', primary: true },
			],
		},
		handlers,
	);
}

/** The pause menu. "How to play", "Settings" and "End this run" open on top of it. */
export function pauseMenu(
	where: string,
	handlers: { how(): void; settings(): void; end(): void; menu(): void },
	onClose: () => void,
): DialogHandle {
	return actionDialog(
		{
			title: 'Paused',
			className: 'dialog--pause',
			layout: 'menu',
			onClose,
			body: `<p class="pause__line"><b>Klonk</b><br>${where}</p>`,
			actions: [
				{ id: 'resume', label: 'Resume', primary: true },
				{ id: 'how', label: 'How to play', stay: true },
				{ id: 'settings', label: 'Settings', stay: true },
				{ id: 'end', label: 'End this run', stay: true },
				{ id: 'menu', label: 'Main menu' },
			],
			footer: isStandalone() ? '' : `<a class="btn btn--ghost btn--block" href="../">${icon('back')}<span>Back to the arcade</span></a>`,
		},
		handlers,
	);
}

export function confirmEndRun(onEnd: () => void) {
	actionDialog(
		{
			title: 'End this run?',
			body: `<p class="dialog__lead">The run ends here. There is no way back.</p>`,
			actions: [
				{ id: 'keep', label: 'Keep playing', focus: true },
				{ id: 'end', label: 'End the run', primary: true },
			],
		},
		{ end: onEnd },
	);
}

/** No useful move is left on the table. */
export function noMovesLeft(opts: { reachedTarget: boolean; target: number; hasTricks: boolean }, handlers: { trick(): void; end(): void }) {
	const lead = opts.reachedTarget
		? 'You passed the target, but the table is out of moves. It pays the base pay only.'
		: `The table is out of moves, and the score is short of ${opts.target}. This ends the run.`;
	actionDialog(
		{
			title: 'No moves left',
			dismissable: false,
			body: `<p class="dialog__lead">${lead}</p>${opts.hasTricks ? `<p class="dialog__note">A Trick might still help.</p>` : ''}`,
			actions: [
				...(opts.hasTricks ? [{ id: 'trick', label: 'Use a Trick' }] : []),
				{ id: 'end', label: 'End the table', primary: true },
			],
		},
		handlers,
	);
}
