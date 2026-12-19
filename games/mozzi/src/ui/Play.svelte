<!--
	The play screen, layout C ("thumb zone"): tools in the top bar, the board, then
	a numbers row and a colors row at the bottom, in reach of the thumb.
	A hint opens as a sheet in place of the two rows; the board shrinks but stays in view.
-->
<script module lang="ts">
	import type { Earning } from '../app/shop.ts';
	import type { WinShow } from '../app/wins.ts';

	export interface FinishInfo {
		isBest: boolean;
		best: number | null;
		streak: number;
		dailyToday: boolean;
		earned: Earning[];
		coins: number;
		/** The win show to play. */
		show: WinShow;
	}
</script>

<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { audio } from '../app/audio.ts';
	import type { Action, Event } from '../app/game.ts';
	import { clashCells, newGame, pairCounts, step, toSave } from '../app/game.ts';
	import type { Pad } from '../app/input.ts';
	import { listenGamepad, listenKeys, moveFocus } from '../app/input.ts';
	import type { GameSave, Settings } from '../app/save.ts';
	import { formatTime } from '../app/save.ts';
	import { cellName } from '../core/grid.ts';
	import type { Puzzle } from '../core/types.ts';
	import { COLOR_NAMES, sentenceText } from '../core/words.ts';
	import { colorLabel, colorName } from './bits.ts';
	import type { Face, FaceAnim } from './Board.svelte';
	import Board from './Board.svelte';
	import Coach from './Coach.svelte';
	import type { FxApi } from './Fx.svelte';
	import Fx, { tileCenter } from './Fx.svelte';
	import HintPanel, { marksFor } from './HintPanel.svelte';
	import Icon from './Icon.svelte';
	import Mini from './Mini.svelte';
	import type { MozziMood } from './Mozzi.svelte';
	import Mozzi, { lookAt } from './Mozzi.svelte';
	import Results from './Results.svelte';
	import Shape from './Shape.svelte';
	import { autofocus } from './focus.ts';
	import { SHOWS } from './win/shows.ts';
	import type { Stage } from './win/stage.ts';
	import { openStage } from './win/stage.ts';

	interface Props {
		puzzle: Puzzle;
		label: string;
		sub: string;
		saved?: GameSave;
		settings: Settings;
		calm: boolean;
		keysShown: boolean;
		tutorial: boolean;
		onTutorialDone: () => void;
		onSave: (g: GameSave) => void;
		onFinish: (g: { time: number; hints: number; shown: number }) => FinishInfo;
		onQuit: () => void;
		onNext?: () => void;
		nextLabel?: string;
		onSettings: () => void;
		onRules: () => void;
		/** Set by the app when the phone's back button was pressed. */
		backSignal: number;
		/** True while the settings dialog is on top: input goes there. */
		covered: boolean;
	}

	let props: Props = $props();

	const NUM_KEYS = ['1', '2', '3', '4'];
	const COLOR_KEYS = ['Q', 'W', 'E', 'R'];

	// One window per mount (the app remounts Play for a new window), so these stay fixed.
	const puzzle = untrack(() => props.puzzle);
	const onSave = untrack(() => props.onSave);
	const settings = $derived(props.settings);
	const calm = $derived(props.calm);

	let game = $state.raw(untrack(() => newGame(props.puzzle, props.saved)));
	const dispatch = (a: Action) => {
		addClockTime(); // a move counts the time up to it, so a solve gets the exact time
		game = step(game, a);
	};
	let paused = $state(false);
	let confirmReset = $state(false);
	let pairsOpen = $state(false);
	let result = $state.raw<(FinishInfo & { time: number; hints: number; shown: number }) | null>(null);
	let faces = $state.raw<Face[]>(Array.from({ length: 16 }, () => ({ bump: 0, anim: '' as FaceAnim })));
	let shake = $state.raw<number[]>([]);
	let flash = $state.raw<number[]>([]);
	let toast = $state('');
	let live = $state('');
	// Mozzi: a mood that falls back to idle, a tile color that hops, and a nap when left alone.
	let mood = $state<MozziMood>('idle');
	let hop = $state.raw<{ color: number; n: number } | null>(null);
	let moodTimer = 0;
	let lastAct = performance.now();
	const feel = (m: MozziMood, ms = 700) => {
		clearTimeout(moodTimer);
		mood = m;
		if (m !== 'cheer') moodTimer = window.setTimeout(() => (mood = 'idle'), ms);
	};
	let tut = $state(untrack(() => (props.tutorial ? 0 : -1)));
	let fx: FxApi | undefined = $state.raw();

	// The board fills the space the bars leave, as a square.
	let wrap: HTMLDivElement | undefined = $state();
	let size = $state(300);
	onMount(() => {
		const el = wrap;
		if (!el) return;
		const fit = () => (size = Math.floor(Math.max(180, Math.min(el.clientWidth - 30, el.clientHeight - 30, 620))));
		const ro = new ResizeObserver(fit);
		ro.observe(el);
		fit();
		return () => ro.disconnect();
	});

	const board = $derived(game.board);
	const showClashes = $derived(settings.showClashes);
	const clashes = $derived(showClashes ? clashCells(board) : new Set<number>());
	const counts = $derived(pairCounts(board));
	const marks = $derived(marksFor(game.hint, flash));
	const blocked = $derived(paused || !!result || confirmReset || pairsOpen);

	const say = (text: string) => {
		toast = text;
		window.setTimeout(() => {
			if (toast === text) toast = '';
		}, 2000);
	};
	/** Words for screen readers (a polite live region). */
	const tell = (text: string) => {
		live = live === text ? `${text} ` : text;
	};
	const buzz = (ms: number) => settings.haptics && navigator.vibrate?.(ms);
	const bump = (cell: number, anim: FaceAnim) => {
		faces = faces.map((x, i) => (i === cell ? { bump: x.bump + 1, anim } : x));
	};

	// ---------------------------------------------------------------- feel: sound, particles, motion, and spoken updates
	const tick = $derived(game.tick);
	$effect(() => {
		void tick;
		untrack(() => {
			if (game.events.length) {
				lastAct = performance.now();
				planDoze();
			}
			for (const e of game.events) respond(e);
		});
	});

	// Mozzi dozes off after 25 seconds without a move, and wakes on the next one.
	// One timer, set again by each move, so a still screen wakes the phone once, not every few seconds.
	const DOZE_AFTER_MS = 25000;
	const DOZE_RETRY_MS = 3000; // busy (a hint is open, or a mood is playing): look again soon
	let dozeTimer = 0;
	function planDoze(ms = DOZE_AFTER_MS) {
		clearTimeout(dozeTimer);
		dozeTimer = window.setTimeout(doze, ms);
	}
	function doze() {
		if (game.solved) return;
		const quietFor = performance.now() - lastAct;
		if (quietFor < DOZE_AFTER_MS) planDoze(DOZE_AFTER_MS - quietFor);
		else if (game.hint || mood !== 'idle') planDoze(DOZE_RETRY_MS);
		else mood = 'sleep';
	}
	onMount(() => {
		planDoze();
		return () => clearTimeout(dozeTimer);
	});

	// The win show: the last tile fills first, then Mozzi takes the window over.
	const FILL_MS = 380;
	const CALM_WIN_MS = 900;
	let stage: Stage | null = null;
	let showTimer = 0;
	function celebrate(show: WinShow, done: () => void) {
		feel('cheer');
		audio.duck(5);
		if (calm) {
			// Reduced motion: no show, just the chord, the still glow and a little confetti.
			audio.play('solve', { delay: 0.2 });
			for (let i = 0; i < 16; i++) {
				const { cx, cy } = tileCenter(i);
				window.setTimeout(() => fx?.burst('shard', cx, cy, 3), 300 + i * 45);
			}
			showTimer = window.setTimeout(done, CALM_WIN_MS);
			return;
		}
		showTimer = window.setTimeout(() => {
			const play = wrap?.closest<HTMLElement>('.play');
			if (!wrap || !play) return done();
			// Measured now, not at the move: a closing hint sheet can still change the size.
			stage = openStage(wrap, play, game.board.color, fx, buzz);
			showTimer = window.setTimeout(done, SHOWS[show](stage));
		}, FILL_MS);
	}
	function stopShow() {
		stage?.stop();
		stage = null;
	}
	onMount(() => () => {
		clearTimeout(showTimer);
		stopShow();
	});
	$effect(() => {
		// The show is drawn for one window size. If that changes, the tiles go home and the results come as planned.
		void size;
		untrack(stopShow);
	});

	function respond(e: Event) {
		const g = game;
		switch (e.kind) {
			case 'select':
				audio.play('select');
				if (mood === 'sleep') feel('happy', 500);
				break;
			case 'place': {
				const { cx, cy } = tileCenter(e.cell);
				bump(e.cell, e.full ? 'full' : e.axis === 'num' ? 'num' : 'color');
				feel(e.full ? 'squish' : 'happy', e.full ? 550 : 450);
				if (e.axis === 'color') hop = { color: e.value, n: (hop?.n ?? 0) + 1 };
				audio.play(e.axis === 'num' ? (`num${e.value}` as 'num0') : (`color${e.value}` as 'color0'));
				const n = g.board.num[e.cell];
				const c = g.board.color[e.cell];
				tell(`${cellName(e.cell)}: ${[n >= 0 ? n + 1 : '', c >= 0 ? COLOR_NAMES[c] : ''].filter(Boolean).join(', ')}${e.full ? '. Glued in.' : ''}`);
				if (e.full) {
					audio.play('glue', { delay: 0.05 });
					fx?.burst('glue', cx, cy, 10);
					buzz(12);
				} else buzz(6);
				const t = tut;
				if (t === 1 && e.axis === 'num') tut = 2;
				if (t === 2 && e.axis === 'color') tut = 3;
				break;
			}
			case 'erase':
				bump(e.cell, 'erase');
				audio.play('erase');
				tell(`${cellName(e.cell)} cleared`);
				break;
			case 'note':
				audio.play('note');
				break;
			case 'undo':
				audio.play('undo');
				tell('Undone');
				break;
			case 'locked':
				audio.play('locked');
				feel('no', 900);
				shake = [e.cell];
				window.setTimeout(() => (shake = []), 380);
				say('That part is a clue. It can’t change.');
				tell('That part is a clue.');
				break;
			case 'clash':
				audio.play('clash', { delay: 0.15 });
				window.setTimeout(() => feel('wince', 1300), 120);
				shake = e.cells;
				window.setTimeout(() => (shake = []), 420);
				buzz(30);
				tell(`Clash: ${e.cells.map(cellName).join(' and ')} break a rule.`);
				break;
			case 'solved': {
				buzz(40);
				tell('Window mended!');
				const info = props.onFinish({ time: g.elapsed, hints: g.hints, shown: g.shown });
				celebrate(info.show, () => (result = { ...info, time: g.elapsed, hints: g.hints, shown: g.shown }));
				break;
			}
			case 'hint':
				audio.play('hint');
				feel('think', 900);
				break;
			case 'reset':
				audio.play('page');
				faces = faces.map((x) => ({ bump: x.bump + 1, anim: 'erase' }));
				break;
		}
	}

	// Read hints aloud as they open.
	const hintView = $derived(game.hint);
	$effect(() => {
		const h = hintView;
		if (!h) return;
		untrack(() => {
			if (h.hint.kind === 'wrong') tell([h.hint.where, ...(h.level >= 2 ? h.hint.why : [])].map(sentenceText).join(' '));
			else if (h.hint.kind === 'step') {
				const ex = h.hint.ex;
				tell(h.level === 1 ? sentenceText(ex.where) : [ex.question, ...ex.reasons.map((r) => r.says), ex.answer].map(sentenceText).join(' '));
			}
		});
	});

	// ---------------------------------------------------------------- time and saving
	// The clock counts from timestamps: `clockFrom` is when its time was last added
	// to the game (0 while it is stopped). A tick only shows the time: once a second,
	// just after the shown second turns, so a late timer never skips a second.
	// A move, a pause or a solve adds the exact time.
	const CLOCK_SLACK_MS = 20;
	let clockFrom = 0;
	let clockTimer = 0;
	function addClockTime() {
		if (!clockFrom) return;
		const now = performance.now();
		const ms = now - clockFrom;
		clockFrom = now;
		if (ms > 0) game = step(game, { type: 'time', ms });
	}
	function planClockTick() {
		clockTimer = window.setTimeout(tickClock, 1000 - (game.elapsed % 1000) + CLOCK_SLACK_MS);
	}
	function tickClock() {
		addClockTime();
		planClockTick();
	}
	const solved = $derived(game.solved);
	$effect(() => {
		// Hiding the page pauses the game (below), so the clock never ticks in the background.
		if (blocked || solved || tut >= 0) {
			untrack(addClockTime); // the time up to the stop
			clockFrom = 0;
			return;
		}
		if (!clockFrom) clockFrom = performance.now();
		untrack(planClockTick);
		// Never change `game` in this cleanup. Svelte shows a cleanup the state from before
		// the change, so it would put the board from before the winning move back.
		return () => clearTimeout(clockTimer);
	});

	const notes = $derived(game.notes);
	const hintCount = $derived(game.hints);
	const shownCount = $derived(game.shown);
	const timeStep = $derived(Math.floor(game.elapsed / 5000));
	$effect(() => {
		// Save on every change, and every few seconds of time.
		void [board, notes, hintCount, shownCount, timeStep];
		untrack(() => {
			if (!game.solved) onSave(toSave(game));
		});
	});

	onMount(() => () => {
		addClockTime(); // the time since the last tick counts too
		if (!game.solved) onSave(toSave(game));
	});

	onMount(() => {
		const hide = () => document.visibilityState === 'hidden' && !game.solved && (paused = true);
		document.addEventListener('visibilitychange', hide);
		return () => document.removeEventListener('visibilitychange', hide);
	});

	// The phone's back button closes what is open, else pauses. It never leaves.
	const firstBack = untrack(() => props.backSignal);
	$effect(() => {
		if (props.backSignal === firstBack) return;
		untrack(() => {
			if (confirmReset) confirmReset = false;
			else if (pairsOpen) pairsOpen = false;
			else if (game.hint) dispatch({ type: 'closeHint' });
			else if (result) props.onQuit();
			else paused = !paused;
		});
	});

	// ---------------------------------------------------------------- actions
	const tapTile = (cell: number) => {
		if (blocked) return;
		dispatch({ type: 'select', cell });
		if (tut === 0) tut = 1;
	};
	const pressNum = (v: number) => dispatch({ type: 'set', axis: 'num', value: v });
	const pressColor = (v: number) => dispatch({ type: 'set', axis: 'color', value: v });
	const pickPair = (p: number) => {
		const cells = game.board.num.flatMap((n, i) => (n >= 0 && game.board.color[i] >= 0 && n * 4 + game.board.color[i] === p ? [i] : []));
		pairsOpen = false;
		flash = cells;
		window.setTimeout(() => (flash = []), 1400);
		audio.play('ui');
		if (!cells.length) say(`The ${COLOR_NAMES[p & 3]} ${(p >> 2) + 1} isn’t in the window yet.`);
	};
	const cycle = (axis: 'num' | 'color') => {
		const now = (axis === 'num' ? game.board.num : game.board.color)[game.sel];
		dispatch({ type: 'set', axis, value: now === 3 ? 3 : now + 1 }); // picking 4 again clears it
	};
	const focusTile = (cell: number) => document.querySelector<HTMLElement>(`[data-cell="${cell}"]`)?.focus();

	function onKey(e: KeyboardEvent) {
		if (props.covered || e.target instanceof HTMLInputElement) return;
		if (e.key === 'Escape') {
			e.preventDefault();
			if (confirmReset) confirmReset = false;
			else if (pairsOpen) pairsOpen = false;
			else if (game.hint) dispatch({ type: 'closeHint' });
			else if (!result) paused = !paused;
			return;
		}
		if (blocked) {
			if (e.key.startsWith('Arrow')) {
				e.preventDefault();
				moveFocus(e.key.slice(5).toLowerCase() as 'up');
			}
			return;
		}
		const k = e.key.toLowerCase();
		const mod = e.metaKey || e.ctrlKey;
		const arrows: Record<string, [number, number]> = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] };
		if (arrows[k]) {
			e.preventDefault();
			dispatch({ type: 'move', dr: arrows[k][0], dc: arrows[k][1] });
			if (tut === 0) tut = 1;
			return;
		}
		if (mod && k === 'z') {
			e.preventDefault();
			dispatch({ type: e.shiftKey ? 'redo' : 'undo' });
			return;
		}
		if (mod || e.altKey) return;
		if ('1234'.includes(k) && k) pressNum(Number(k) - 1);
		else if ('5678'.includes(k) && k) pressColor(Number(k) - 5);
		else if ('qwer'.includes(k) && k) pressColor('qwer'.indexOf(k));
		else if (k === 'backspace' || k === 'delete' || k === '0' || k === 'x') dispatch({ type: 'erase' });
		else if (k === 'n' || k === ' ') dispatch({ type: 'toggleNotes' });
		else if (k === 'z') dispatch({ type: e.shiftKey ? 'redo' : 'undo' });
		else if (k === 'y') dispatch({ type: 'redo' });
		else if (k === 'h') dispatch({ type: 'hint' });
		else if (k === 'p') pairsOpen = true;
		else if (k === 'enter' && game.hint) dispatch({ type: 'hintLevel', level: game.hint.level === 1 ? 2 : 3 });
		else return;
		e.preventDefault();
	}

	function onPad(cmd: Pad) {
		if (props.covered) return;
		const active = document.activeElement as HTMLElement | null;
		const onTile = !!active?.dataset?.cell || active === document.body || !active;
		if (cmd === 'start') {
			if (!result) paused = !paused;
			return;
		}
		if (blocked || !onTile) {
			if (cmd === 'up' || cmd === 'down' || cmd === 'left' || cmd === 'right') moveFocus(cmd);
			else if (cmd === 'a') active?.click();
			else if (cmd === 'b') {
				if (confirmReset) confirmReset = false;
				else if (pairsOpen) pairsOpen = false;
				else if (paused) paused = false;
				else focusTile(game.sel);
			}
			return;
		}
		const dirs: Record<string, [number, number]> = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
		if (dirs[cmd]) {
			const r = Math.floor(game.sel / 4) + dirs[cmd][0];
			const c = (game.sel % 4) + dirs[cmd][1];
			if (r < 0 || r > 3 || c < 0 || c > 3) {
				focusTile(game.sel);
				moveFocus(cmd as 'up');
			} else {
				dispatch({ type: 'select', cell: r * 4 + c });
				focusTile(r * 4 + c);
			}
			return;
		}
		if (cmd === 'a') cycle('num');
		else if (cmd === 'x') cycle('color');
		else if (cmd === 'y') dispatch({ type: 'toggleNotes' });
		else if (cmd === 'b') game.hint ? dispatch({ type: 'closeHint' }) : dispatch({ type: 'erase' });
		else if (cmd === 'lb') dispatch({ type: 'undo' });
		else if (cmd === 'rb') dispatch({ type: 'redo' });
		else if (cmd === 'select') dispatch({ type: 'hint' });
	}

	onMount(() => {
		const stopKeys = listenKeys(onKey);
		const stopPad = listenGamepad(onPad);
		return () => {
			stopKeys();
			stopPad();
		};
	});

	// Keep the picked tile focused for keyboard and gamepad users.
	const sel = $derived(game.sel);
	$effect(() => {
		const s = sel;
		untrack(() => {
			const active = document.activeElement as HTMLElement | null;
			if (active?.dataset?.cell) focusTile(s);
		});
	});

	const g = $derived(game);
	const selN = $derived(g.board.num[g.sel]);
	const selC = $derived(g.board.color[g.sel]);
	const lockN = $derived(puzzle.givens.num[g.sel] >= 0);
	const lockC = $derived(puzzle.givens.color[g.sel] >= 0);
	const used = $derived(counts.filter((c) => c > 0).length);
	/** Is the pair (n, c) already finished on another tile? */
	const pairElsewhere = (n: number, c: number) => g.board.num.some((v, i) => i !== g.sel && v === n && g.board.color[i] === c);
</script>

{#snippet pairRow(n: number)}<span class="ph num">{n + 1}</span>{#each [0, 1, 2, 3] as c (c)}{@const k = counts[n * 4 + c]}<button class="pair{k === 1 ? ' used' : ''}{k > 1 ? ' twice' : ''}" onclick={() => pickPair(n * 4 + c)} aria-label="{COLOR_NAMES[c]} {n + 1}: {k === 0 ? 'not used' : k === 1 ? 'used' : 'used twice'}"><Mini {n} {c} size={40} />{#if k > 0}<span class="pair-mark">{#if k > 1}!{:else}<Icon name="check" size={12} />{/if}</span>{/if}</button>{/each}{/snippet}

<div class="play{paused ? ' is-paused' : ''}{g.solved ? ' is-solved' : ''}{g.hint ? ' hint-open' : ''}{g.notesMode ? ' notes-on' : ''}{result ? ' has-result' : ''}" data-layer>
	<header class="bar">
		<button class="puff tool" onclick={() => (paused = true)} aria-label="Pause"><Icon name="pause" /></button>
		<div class="bar-title"><b class="timer" aria-label="Time {formatTime(g.elapsed)}">{settings.showTimer ? formatTime(g.elapsed) : props.label}</b><small>{props.sub}</small></div>
		<div class="bar-tools">
			<button class="puff tool" onclick={() => dispatch({ type: 'undo' })} disabled={!g.past.length} aria-label="Undo"><Icon name="undo" />{#if props.keysShown}<kbd>Z</kbd>{/if}</button>
			<button class="puff tool redo" onclick={() => dispatch({ type: 'redo' })} disabled={!g.future.length} aria-label="Redo"><Icon name="redo" />{#if props.keysShown}<kbd>Y</kbd>{/if}</button>
			<button class="puff tool{g.notesMode ? ' on' : ''}" onclick={() => dispatch({ type: 'toggleNotes' })} aria-pressed={g.notesMode} aria-label="Pencil notes"><Icon name="pencil" />{#if props.keysShown}<kbd>N</kbd>{/if}</button>
			<button class="puff tool" onclick={() => dispatch({ type: 'erase' })} aria-label="Erase tile"><Icon name="erase" />{#if props.keysShown}<kbd>⌫</kbd>{/if}</button>
			<button class="puff tool tool-hint" onclick={() => dispatch({ type: 'hint' })} aria-label="Hint"><Icon name="bulb" />{#if props.keysShown}<kbd>H</kbd>{/if}</button>
		</div>
	</header>

	<main class="stage">
		<div class="board-wrap" bind:this={wrap}>
			<div class="board-box" style:--board="{size}px">
				<Board
					board={g.board}
					givens={puzzle.givens}
					noteNum={g.notes.num}
					noteColor={g.notes.color}
					sel={g.sel}
					showSel={!paused}
					{clashes}
					helpers={settings.helpers && !marks}
					{marks}
					{faces}
					shake={calm ? [] : shake}
					solved={g.solved}
					onTap={tapTile}
					onFocusCell={(cell) => dispatch({ type: 'select', cell })}
				>
					<Fx bind:this={fx} {calm} />
				</Board>
				{#if paused}<div class="frost" aria-hidden="true"></div>{/if}
			</div>
		</div>

		<div class="dock">
			{#if g.hint}
				<HintPanel
					view={g.hint}
					keys={props.keysShown}
					onWhy={() => dispatch({ type: 'hintLevel', level: 2 })}
					onShow={() => dispatch({ type: 'hintLevel', level: 3 })}
					onClose={() => dispatch({ type: 'closeHint' })}
					onFlash={(cells) => (flash = cells)}
				/>
			{:else}
				<div class="controls">
					<div class="status">
						<span class="mode{g.notesMode ? ' on' : ''}" aria-live="polite"><Icon name="pencil" size={15} /> {g.notesMode ? 'Notes on' : 'Notes off'}</span>
						<Mozzi mood={g.solved ? 'cheer' : mood} look={lookAt(g.sel)} {hop} size={46} label="Mozzi. Tap for a hint." onClick={() => dispatch({ type: 'hint' })} />
						<button class="pairs-chip" onclick={() => (pairsOpen = true)} aria-label="Pairs used: {used} of 16. Show all pairs."><Icon name="grid" size={15} /> Pairs <b>{used}</b>/16</button>
					</div>
					<div class="keys" role="group" aria-label="Numbers">
						{#each [0, 1, 2, 3] as v (v)}
							{@const count = g.board.num.filter((n) => n === v).length}
							{@const on = selN === v}
							{@const noted = g.notesMode && g.notes.num[g.sel] & (1 << v)}
							{@const taken = selC >= 0 && selN !== v && pairElsewhere(v, selC)}
							<button
								class="puff key key-num{on ? ' on' : ''}{noted ? ' noted' : ''}{taken ? ' taken' : ''}{count >= 4 ? ' spent' : ''}"
								disabled={lockN && !g.notesMode}
								onclick={() => pressNum(v)}
								aria-pressed={on || !!noted}
								aria-label="{v + 1}{g.notesMode ? ', note' : ''}{taken ? `, the ${COLOR_NAMES[selC]} ${v + 1} is used` : ''}"
								><span class="key-n">{v + 1}</span><span class="pips" aria-hidden="true">{#each [0, 1, 2, 3] as k (k)}<i class={k < count ? 'full' : ''}></i>{/each}</span>{#if taken}<span class="taken-mark" aria-hidden="true"><Icon name="check" size={12} /></span>{/if}{#if props.keysShown}<kbd>{NUM_KEYS[v]}</kbd>{/if}</button
							>
						{/each}
					</div>
					<div class="keys" role="group" aria-label="Glass colors">
						{#each [0, 1, 2, 3] as v (v)}
							{@const on = selC === v}
							{@const noted = g.notesMode && g.notes.color[g.sel] & (1 << v)}
							{@const taken = selN >= 0 && selC !== v && pairElsewhere(selN, v)}
							<button
								class="puff key key-color k{v}{on ? ' on' : ''}{noted ? ' noted' : ''}{taken ? ' taken' : ''}"
								disabled={lockC && !g.notesMode}
								onclick={() => pressColor(v)}
								aria-pressed={on || !!noted}
								aria-label="{colorLabel(v)}{g.notesMode ? ', note' : ''}{taken ? `, the ${COLOR_NAMES[v]} ${selN + 1} is used` : ''}"
								><Shape c={v} /><span class="key-name">{colorName(v)}</span>{#if taken}<span class="taken-mark" aria-hidden="true"><Icon name="check" size={12} /></span>{/if}{#if props.keysShown}<kbd>{COLOR_KEYS[v]}</kbd>{/if}</button
							>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	</main>

	<div class="sr-only" aria-live="polite" role="status">{live}</div>

	{#if toast}
		<div class="toast" role="status">{toast}</div>
	{/if}

	{#if tut >= 0 && !paused}
		<Coach
			step={tut}
			keys={props.keysShown}
			onDone={() => {
				tut = -1;
				props.onTutorialDone();
			}}
		/>
	{/if}

	{#if pairsOpen}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="overlay sheet-overlay" data-layer onclick={() => (pairsOpen = false)}>
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_interactive_supports_focus -->
			<div class="sheet pairs-sheet" role="dialog" aria-label="Pairs" onclick={(e) => e.stopPropagation()}>
				<header><h2>Pairs</h2><button class="puff tool" onclick={() => (pairsOpen = false)} aria-label="Close" use:autofocus><Icon name="close" /></button></header>
				<p class="muted">Each number + color pair is used once. Tap one to find it.</p>
				<div class="pair-table"><span></span>{#each [0, 1, 2, 3] as c (c)}<span class="ph"><Mini {c} size={20} /></span>{/each}{#each [0, 1, 2, 3] as n (n)}{@render pairRow(n)}{/each}</div>
			</div>
		</div>
	{/if}

	{#if paused && !result}
		<div class="overlay" data-layer>
			<div class="card modal pause" role="dialog" aria-label="Paused">
				<h2>Paused</h2>
				<p class="muted">{props.label} · {formatTime(g.elapsed)}</p>
				<div class="stack"><button class="btn btn-main" use:autofocus onclick={() => (paused = false)}><Icon name="play" /> Keep going</button><button class="btn" onclick={() => (confirmReset = true)}><Icon name="reset" /> Start this window over</button><button class="btn" onclick={props.onRules}><Icon name="book" /> How to play</button><button class="btn" onclick={props.onSettings}><Icon name="gear" /> Settings</button><button class="btn" onclick={props.onQuit}><Icon name="home" /> Save and leave</button></div>
			</div>
		</div>
	{/if}

	{#if confirmReset}
		<div class="overlay" data-layer>
			<div class="card modal" role="alertdialog" aria-label="Start over?">
				<h2>Start over?</h2>
				<p>All your tiles and notes come off this window. The clock keeps running. You can undo it.</p>
				<div class="row"><button class="btn" use:autofocus onclick={() => (confirmReset = false)}>Keep going</button><button
						class="btn btn-main"
						onclick={() => {
							dispatch({ type: 'reset' });
							confirmReset = false;
							paused = false;
						}}>Start over</button
					></div>
			</div>
		</div>
	{/if}

	{#if result}
		<Results r={result} label={props.label} onNext={props.onNext} nextLabel={props.nextLabel} onQuit={props.onQuit} {calm} />
	{/if}
</div>
