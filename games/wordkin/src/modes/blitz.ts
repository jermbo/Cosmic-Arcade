// Blitz: sort as many groups as you can before the clock runs out.
// A right group adds time, a wrong pick takes some away. New boards keep coming.
import { frameLoop, onSleep, perfNote } from '@arcade/app-life';
import { buzz, sfx } from '../audio.ts';
import { buildBoard } from '../core/builder.ts';
import { BLITZ } from '../core/economy.ts';
import { makeRng } from '../core/rng.ts';
import { DIFFICULTY, LEVEL_EMOJI, TUNING } from '../core/tuning.ts';
import type { Level } from '../core/types.ts';
import { SortBoard } from '../ui/board.ts';
import { h, wait } from '../ui/dom.ts';
import { calm, pulse, toast } from '../ui/fx.ts';
import { pushKeys } from '../ui/nav.ts';
import { Shell } from '../ui/shell.ts';
import { noteSticker } from '../ui/stickers.ts';
import type { GameCtx, ModeGame } from './ctx.ts';

/**
 * The clock draws a few times a second, not every frame: the bar drains about 2 px a second,
 * so 4 steps a second look smooth. Each new second gets its own frame, right on time.
 */
const CLOCK_STEP_MS = 250;
/** Wake a hair after the second turns over, so the new second is sure to show. */
const SECOND_SLACK_MS = 2;
/** Below this many seconds the clock turns red and beats. */
const LOW_SECONDS = 10;
/** The last seconds each get a tick sound. */
const TICK_SECONDS = 5;

export function startBlitz(ctx: GameCtx): ModeGame {
	const diff = DIFFICULTY[ctx.difficulty];
	const shell = new Shell({
		title: 'Blitz',
		tag: ctx.tag ?? `${Math.round(BLITZ.seconds / 60)} min · ${diff.name}`,
		hearts: 0,
		scale: TUNING.scoreScale[ctx.difficulty],
		hints: diff.hints,
		onHint: () => (over || !board ? null : board.hintKin() ? 'Psst… tiles with the same number are kin.' : null),
		onBack: ctx.exit,
		onHelp: ctx.help,
	});
	let left = BLITZ.seconds * 1000;
	let countedAt = 0; // when the clock last counted down (ms, frame time), or 0 while it is stopped
	let shownSec = -1;
	let shownFill = '';
	let over = false;
	let groups = 0;
	let boards = 0;
	let mistakes = 0;
	let combo = 0;
	let board: SortBoard | null = null;
	let boardNo = 0;
	const solvedLevels: Level[] = [];

	// The clock: a bar that drains (moved by transform only) and the seconds left.
	const fill = h('span', { class: 'clock__fill' });
	const secs = h('strong', { class: 'clock__secs' });
	const count = h('span', { class: 'clock__count' }, '0 groups');
	const clock = h('div', { class: 'clock' }, h('div', { class: 'clock__bar' }, fill), h('div', { class: 'clock__row' }, secs, count));
	const boardBox = h('div', { class: 'blitz__board' });
	shell.main.append(clock, boardBox);

	function newBoard() {
		const rng = makeRng(`${ctx.seed}|${boardNo++}`);
		const next = new SortBoard(buildBoard(rng, { levels: diff.levels }), {
			canPlay: () => !over,
			onSolve: (g, _bar, given) => {
				if (given) return;
				groups++;
				combo++;
				solvedLevels.push(g.level);
				noteSticker(g.id, shell.kip);
				shell.addScore(Math.round(BLITZ.pointsPerGroup * (1 + (combo - 1) * TUNING.comboBonus)));
				addTime(BLITZ.solveBonus);
				sfx.solve(combo);
				shell.kip.react('happy');
				count.textContent = `${groups} ${groups === 1 ? 'group' : 'groups'}`;
				if (next.done) void boardDone();
			},
			onMistake: () => {
				combo = 0;
				mistakes++;
				addTime(-BLITZ.mistakePenalty);
				shell.kip.react('sad');
			},
		});
		board = next;
		boardBox.replaceChildren(next.el);
		if (!calm()) pulse(next.el, 'panel--in');
	}

	async function boardDone() {
		boards++;
		shell.addScore(BLITZ.boardBonus);
		toast(`Board cleared! +${BLITZ.boardBonus}`);
		await wait(calm() ? 200 : 650);
		if (!over) newBoard();
	}

	function addTime(s: number) {
		left = Math.max(0, left + s * 1000);
		const tag = h('span', { class: `clock__delta${s < 0 ? ' clock__delta--minus' : ''}` }, `${s > 0 ? '+' : '−'}${Math.abs(s)}s`);
		clock.append(tag);
		setTimeout(() => tag.remove(), 900);
		pulse(clock, s < 0 ? 'clock--hit' : 'clock--plus');
		if (s < 0) buzz(50);
		loop.wake();
	}

	/** True while a card (help, results) covers the game: the clock waits for the player. */
	const covered = () => document.hidden || !!document.querySelector('.modal:not(.modal--out)');

	/** Counts real time since the last count, so a late frame never slows the clock. */
	function countDown(now: number) {
		if (countedAt) left = Math.max(0, left - (now - countedAt));
		countedAt = now;
	}

	/** Shows the time left. Writes the page only when a value changes. */
	function draw(running: boolean) {
		const k = Math.min(1, left / (BLITZ.seconds * 1000));
		const scale = `scaleX(${k.toFixed(4)})`;
		if (scale !== shownFill) fill.style.transform = shownFill = scale;
		const s = Math.ceil(left / 1000);
		if (s !== shownSec) {
			shownSec = s;
			secs.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
			clock.classList.toggle('clock--low', s <= LOW_SECONDS);
			if (s <= TICK_SECONDS && s > 0 && running) sfx.tick(s);
		}
		// The beat is an endless loop: only while the clock really runs, not behind a card or at 0.
		clock.classList.toggle('clock--beat', running && s > 0 && s <= LOW_SECONDS);
	}

	/** Frames a second until the next visible change: the next bar step or the next second. */
	function nextFrameRate(): number {
		const untilNextSecond = left - (Math.ceil(left / 1000) - 1) * 1000;
		return 1000 / Math.min(CLOCK_STEP_MS, untilNextSecond + SECOND_SLACK_MS);
	}

	// The clock loop: a few frames a second while it runs; none behind a card, at the end,
	// or in the background. Time is counted from timestamps, never from frames.
	const loop = frameLoop((_dt, now) => {
		const running = !over && !covered();
		if (countedAt || running) countDown(now);
		if (!running) countedAt = 0;
		draw(running);
		if (!over && left <= 0) {
			void end();
			return 0;
		}
		if (!running) return 0;
		perfNote('blitz clock');
		return nextFrameRate();
	});
	// In the background the loop stops; count up to now, so the time away is not taken.
	const offSleep = onSleep(() => {
		if (countedAt) countDown(performance.now());
		countedAt = 0;
	});
	// A card can close with the back button, which is no tap: watch for cards coming and going.
	// Only cards: a toast or a confetti layer coming and going needs no clock frame.
	const isCard = (node: Node) => node instanceof HTMLElement && node.classList.contains('modal');
	const cards = new MutationObserver((changes) => {
		if (changes.some((c) => [...c.addedNodes, ...c.removedNodes].some(isCard))) loop.wake();
	});
	cards.observe(shell.el, { childList: true });
	cards.observe(document.body, { childList: true });

	async function end() {
		over = true;
		clock.classList.remove('clock--beat');
		board?.setEnabled(false);
		shell.kip.react('wow', 0);
		toast("Time's up!", 1600);
		sfx.lose();
		await wait(1100);
		const stars = BLITZ.stars.filter((n) => groups >= n).length;
		ctx.finish({
			won: groups > 0,
			score: shell.score,
			stars,
			lines: [`Sorted ${groups} ${groups === 1 ? 'group' : 'groups'} · ${boards} ${boards === 1 ? 'board' : 'boards'} cleared`, `${mistakes} wrong ${mistakes === 1 ? 'pick' : 'picks'}`],
			grid: solvedLevels.map((l) => LEVEL_EMOJI[l]).join(''),
			groups,
		});
	}

	const releaseKeys = pushKeys((key) => {
		if (key === 'Enter') board?.submitKey();
	});
	newBoard();

	return {
		el: shell.el,
		hints: () => shell.hintsUsed,
		destroy: () => {
			over = true;
			loop.stop();
			offSleep();
			cards.disconnect();
			releaseKeys();
			shell.destroy();
		},
	};
}
