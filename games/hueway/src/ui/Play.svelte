<!-- The play screen: the board, Tint, tools, the first-time tips and the results. -->
<script lang="ts" module>
	import type { Earning } from '../app/shop.ts';

	export interface FinishResult {
		isBest: boolean;
		best: number | null;
		streak: number;
		dailyToday: boolean;
		earned: Earning[];
		coins: number;
		/** A lab puzzle: it never pays. */
		lab?: boolean;
	}
</script>

<script lang="ts">
	import { every, onLife } from '@arcade/app-life';
	import { onMount, untrack } from 'svelte';
	import { audio } from '../app/audio.ts';
	import type { Drag, Paths } from '../app/game.ts';
	import { cutColors, dragTo, dragView, emptyPaths, hintColor, isLinked, isSolved, progress, samePaths, showLine, startDrag } from '../app/game.ts';
	import type { GameSave, Settings } from '../app/save.ts';
	import { formatTime } from '../app/save.ts';
	import type { Looks } from '../app/shop.ts';
	import type { Puzzle } from '../core/types.ts';
	import Board, { DEMO } from './Board.svelte';
	import CoinChip from './CoinChip.svelte';
	import DevChip from './DevChip.svelte';
	import Icon from './Icon.svelte';
	import type { TintMood } from './Tint.svelte';
	import Tint from './Tint.svelte';

	interface PlayProps {
		puzzle: Puzzle;
		label: string;
		sub: string;
		saved?: GameSave;
		settings: Settings;
		looks: Looks;
		calm: boolean;
		keysShown: boolean;
		tutorial: boolean;
		onTutorialDone: () => void;
		onSave: (g: GameSave) => void;
		onFinish: (f: { time: number; hints: number; moves: number; perfect: boolean }) => FinishResult;
		onQuit: () => void;
		onNext?: () => void;
		nextLabel?: string;
		onSettings: () => void;
		backSignal: number;
		/** True while a dialog covers the game (the timer stops). */
		covered: boolean;
	}

	let props: PlayProps = $props();

	// The puzzle and the saved game are read once: the screen is remade for a new puzzle.
	const p = untrack(() => props.puzzle);
	const saved = untrack(() => props.saved);
	/** Saves the game as the screen closes (bound to this puzzle). */
	const saveOnClose = untrack(() => props.onSave);
	const settings = $derived(props.settings);
	const looks = $derived(props.looks);

	let paths = $state.raw<Paths>(saved?.paths ?? emptyPaths(p));
	let drag = $state.raw<Drag | null>(null);
	let history = $state.raw<Paths[]>([]);
	/** The time on screen. The real time comes from elapsedNow(). */
	let elapsed = $state(saved?.elapsed ?? 0);
	let hints = $state(saved?.hints ?? 0);
	let moves = $state(saved?.moves ?? 0);
	let lastColor = $state(saved?.lastColor ?? -1);
	let shown = $state.raw<number[]>(saved?.shown ?? []);
	let solved = $state(false);
	let result = $state.raw<(FinishResult & { time: number; moves: number; perfect: boolean }) | null>(null);
	let pulse = $state(-1);
	let cursor = $state(-1);
	let mood = $state<TintMood>('idle');
	let tintColor = $state(-1);
	let tips = $state(untrack(() => props.tutorial));
	let restartAsk = $state(false);

	let dragNow: Drag | null = null;
	/** When the player last did something (Tint dozes off after a while). */
	let lastActive = $state(Date.now());

	const view = $derived(drag ? dragView(drag) : paths);
	const linked = $derived(p.pairs.map((_, k) => isLinked(p, view, k)));
	const pr = $derived(progress(p, view));

	// The timer runs while the board is in view and not solved.
	const paused = $derived(solved || props.covered || tips);

	/** The timer shows whole seconds, so it only needs to update once a second. */
	const TIMER_TICK_MS = 1000;
	/** Tint dozes off after this long with no moves. */
	const DOZE_AFTER_MS = 45000;

	// Time is counted from timestamps, not from ticks, so no tick can lose time.
	// `banked` is the time of the stretches already played; `runningSince` is when
	// the current stretch began (0 while the timer stands still).
	let banked = untrack(() => elapsed);
	let runningSince = 0;
	const elapsedNow = () => banked + (runningSince ? performance.now() - runningSince : 0);
	const startTimer = () => {
		if (!runningSince) runningSince = performance.now();
	};
	const stopTimer = () => {
		banked = elapsedNow();
		runningSince = 0;
		elapsed = banked;
	};

	$effect(() => {
		if (paused) return;
		startTimer();
		// Time in the background does not count.
		const stopLife = onLife((asleep) => (asleep ? stopTimer() : startTimer()));
		// No timer on screen: nothing to update until the end.
		const stopTick = settings.showTimer ? every(TIMER_TICK_MS, () => (elapsed = elapsedNow())) : () => {};
		return () => {
			stopTick();
			stopLife();
			stopTimer();
		};
	});

	// Tint dozes off after a while with no moves: one timer, not a check each tick.
	$effect(() => {
		if (paused || mood !== 'idle') return;
		const wait = Math.max(0, DOZE_AFTER_MS - (Date.now() - lastActive));
		const id = window.setTimeout(() => (mood = 'sleepy'), wait);
		return () => clearTimeout(id);
	});

	// Keep the game saved as it goes.
	const current = (): GameSave | null => (solved ? null : { paths, elapsed: elapsedNow(), hints, moves, lastColor, shown });
	$effect(() => {
		void paths;
		void hints;
		void moves;
		untrack(() => {
			const g = current();
			if (g) props.onSave(g);
		});
	});
	onMount(() => () => {
		const g = untrack(current);
		if (g) saveOnClose(g);
	});

	// The back button leaves the game (it is saved).
	const firstBack = untrack(() => props.backSignal);
	$effect(() => {
		if (props.backSignal === firstBack) return;
		untrack(() => {
			if (tips) return closeTips();
			props.onQuit();
		});
	});

	const wake = () => {
		lastActive = Date.now();
		if (mood === 'sleepy') mood = 'idle';
	};
	const buzz = (ms: number) => settings.haptics && navigator.vibrate?.(ms);

	function closeTips() {
		tips = false;
		props.onTutorialDone();
		audio.play('ui');
	}

	function win(next: Paths, hintsNow: number, movesNow: number) {
		solved = true;
		mood = 'happy';
		tintColor = -1;
		cursor = -1;
		audio.play('solve');
		audio.duck(4);
		buzz(30);
		const time = elapsedNow();
		elapsed = time;
		const perfect = hintsNow === 0 && movesNow <= p.pairs.length;
		const res = props.onFinish({ time, hints: hintsNow, moves: movesNow, perfect });
		window.setTimeout(() => (result = { ...res, time, moves: movesNow, perfect }), props.calm ? 300 : 1300);
		void next;
	}

	/** Makes `next` the board, with undo. `color` is the line that moved (for the move count). */
	function commit(next: Paths, color: number) {
		const before = paths;
		if (samePaths(before, next)) return;
		history = [...history.slice(-80), before];
		paths = next;
		let movesNow = moves;
		if (color >= 0 && color !== lastColor) {
			movesNow = moves + 1;
			moves = movesNow;
			lastColor = color;
		}
		if (isSolved(p, next)) win(next, hints, movesNow);
	}

	function down(cell: number) {
		if (solved || tips) return;
		wake();
		const d = startDrag(p, paths, cell);
		if (!d) return;
		dragNow = d;
		drag = d;
		tintColor = d.color;
		mood = 'draw';
		audio.play('pick');
		buzz(6);
	}

	function move(cell: number) {
		const d = dragNow;
		if (!d) return;
		const next = dragTo(p, d, cell);
		if (next === d || next.path === d.path) return;
		const beforeView = dragView(d);
		const afterView = dragView(next);
		if (next.path.length > d.path.length) {
			audio.step(next.color, next.path.length);
			if (isLinked(p, afterView, next.color)) {
				audio.play('link');
				pulse = next.color;
				mood = 'wow';
				buzz(14);
			}
		}
		if (cutColors(next, afterView).length > cutColors(d, beforeView).length) audio.play('cut');
		dragNow = next;
		drag = next;
	}

	function up() {
		const d = dragNow;
		if (!d) return;
		dragNow = null;
		drag = null;
		const next = dragView(d);
		if (d.path.length === 1 && d.base[d.color].length > 1) audio.play('clear');
		if (mood === 'draw' || mood === 'wow') mood = 'idle';
		commit(next, d.color);
	}

	function undo() {
		if (solved || !history.length) return;
		wake();
		paths = history[history.length - 1];
		history = history.slice(0, -1);
		audio.play('undo');
	}

	function restart() {
		restartAsk = false;
		if (solved) return;
		commit(emptyPaths(p), -1);
		shown = [];
		audio.play('clear');
	}

	function hint() {
		if (solved) return;
		wake();
		const k = hintColor(p, paths);
		if (k < 0) return;
		const next = showLine(p, paths, k);
		const hintsNow = hints + 1;
		hints = hintsNow;
		shown = [...new Set([...shown, k])];
		history = [...history.slice(-80), paths];
		paths = next;
		pulse = k;
		tintColor = k;
		mood = 'wow';
		audio.play('hint');
		window.setTimeout(() => (mood = 'idle'), 900);
		if (isSolved(p, next)) win(next, hintsNow, moves);
	}

	// The pulse plays once.
	$effect(() => {
		if (pulse < 0) return;
		const id = window.setTimeout(() => (pulse = -1), 700);
		return () => clearTimeout(id);
	});

	// Keyboard: arrows move, Space or Enter picks up and drops a line.
	onMount(() => {
		const onKey = (e: KeyboardEvent) => {
			if (props.covered || solved || tips || restartAsk) return;
			if (e.target instanceof HTMLElement && e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) return;
			const dirs: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
			if (dirs[e.key]) {
				e.preventDefault();
				if (cursor < 0) return (cursor = 0);
				const r = Math.floor(cursor / p.w) + dirs[e.key][0];
				const col = (cursor % p.w) + dirs[e.key][1];
				if (r < 0 || r >= p.h || col < 0 || col >= p.w) return;
				const next = r * p.w + col;
				if (dragNow) {
					move(next);
					// A blocked step keeps the cursor on the line's end.
					const path = dragNow.path;
					if (path[path.length - 1] !== next) return audio.play('blocked');
				}
				cursor = next;
			} else if (e.key === ' ' || e.key === 'Enter') {
				e.preventDefault();
				if (dragNow) up();
				else if (cursor >= 0) down(cursor);
				else cursor = 0;
			} else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') {
				e.preventDefault();
				if (!dragNow) undo();
			} else if (e.key === 'h' || e.key === 'H') {
				if (!dragNow) hint();
			} else if (e.key === 'Escape' && dragNow) {
				e.preventDefault();
				e.stopPropagation();
				up();
			}
		};
		window.addEventListener('keydown', onKey, true);
		return () => window.removeEventListener('keydown', onKey, true);
	});

	const timeText = $derived(formatTime(elapsed));
</script>

<div class="play" data-size={p.w}>
	<header class="bar">
		<button type="button" class="icon-btn" onclick={props.onQuit} aria-label="Back to the menu">
			<Icon name="back" />
		</button>
		<div class="bar-title">
			<b>{props.label}</b>
			<span>{props.sub}</span>
		</div>
		{#if settings.showTimer}
			<span class="timer" aria-label={`Time ${timeText}`}>
				{timeText}
			</span>
		{/if}
		<button type="button" class="icon-btn" onclick={props.onSettings} aria-label="Settings">
			<Icon name="gear" />
		</button>
	</header>

	<div class="status">
		<Tint color={tintColor} {mood} size={46} />
		<div class="status-text" aria-live="polite">
			<span>
				<b>{pr.linked}</b>/{pr.total} lines
			</span>
			<span>
				<b>{pr.fillPct}%</b> filled
			</span>
		</div>
		<div class="fill-meter" aria-hidden="true">
			<i style={`width: ${pr.fillPct}%`}></i>
		</div>
	</div>

	<div class="board-wrap">
		<Board
			puzzle={p}
			paths={view}
			lineLook={looks.line}
			dotLook={looks.dot}
			marks={settings.dotMarks}
			tint={settings.fillTint}
			drawing={drag ? drag.color : -1}
			{linked}
			cursor={props.keysShown && !solved ? cursor : -1}
			{pulse}
			{solved}
			onDown={down}
			onMove={move}
			onUp={up}
			label={`${p.w} by ${p.h} board, ${pr.linked} of ${pr.total} lines linked, ${pr.fillPct}% filled`}
		/>
	</div>

	<DevChip {p} />

	<footer class="tools">
		<button type="button" class="tool" onclick={undo} disabled={!history.length || solved}>
			<Icon name="undo" />
			<span>Undo</span>
		</button>
		<button type="button" class="tool" onclick={() => (restartAsk = true)} disabled={solved || pr.filled === p.pairs.length * 2}>
			<Icon name="reset" />
			<span>Clear</span>
		</button>
		<button type="button" class="tool tool-hint" onclick={hint} disabled={solved}>
			<Icon name="bulb" />
			<span>Hint{hints > 0 ? ` · ${hints}` : ''}</span>
		</button>
	</footer>
	{#if props.keysShown}
		<p class="key-help">Arrows move · Space picks up and drops · Z undo · H hint</p>
	{/if}

	{#if restartAsk}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="sheet-back" onclick={() => (restartAsk = false)}>
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_interactive_supports_focus -->
			<div class="sheet small" role="dialog" aria-modal="true" aria-label="Clear the board" onclick={(e) => e.stopPropagation()}>
				<h2>Clear every line?</h2>
				<p>The dots stay. You can undo this.</p>
				<div class="row">
					<button type="button" class="btn" onclick={() => (restartAsk = false)}>Keep them</button>
					<!-- svelte-ignore a11y_autofocus -->
					<button type="button" class="btn primary" onclick={restart} autofocus>Clear</button>
				</div>
			</div>
		</div>
	{/if}

	{#if tips}
		<div class="sheet-back">
			<div class="sheet tips" role="dialog" aria-modal="true" aria-label="How to play">
				<Tint mood="happy" color={1} size={54} />
				<h2>Join the colors</h2>
				<Board puzzle={DEMO} paths={DEMO.solution} lineLook={looks.line} dotLook={looks.dot} marks={settings.dotMarks} tint={settings.fillTint} drawing={-1} linked={[true, true]} className="demo" label="A solved 3 by 3 board" />
				<ol>
					<li>Drag from a dot to the dot of the same color.</li>
					<li>Lines can't cross. Draw over a line to cut it.</li>
					<li>Fill every square to win.</li>
				</ol>
				<!-- svelte-ignore a11y_autofocus -->
				<button type="button" class="btn primary wide" onclick={closeTips} autofocus>Let’s go</button>
			</div>
		</div>
	{/if}

	{#if result}
		<div class="sheet-back">
			<div class="sheet results" role="dialog" aria-modal="true" aria-label="Puzzle solved">
				<Tint mood="happy" color={result.perfect ? 4 : -1} size={64} />
				<h2>{result.perfect ? 'Perfect!' : 'Solved!'}</h2>
				<div class="stats">
					<div>
						<span>Time</span>
						<b>{formatTime(result.time)}</b>
					</div>
					<div>
						<span>Moves</span>
						<b>{result.moves}/{p.pairs.length}</b>
					</div>
					<div>
						<span>{result.dailyToday ? 'Streak' : 'Best'}</span>
						<b>{result.dailyToday ? `${result.streak} day${result.streak === 1 ? '' : 's'}` : result.best !== null ? formatTime(result.best) : '–'}</b>
					</div>
				</div>
				{#if result.isBest}<p class="badge">New best time</p>{/if}
				{#if result.earned.length > 0}
					<ul class="earned">
						{#each result.earned as e, i (i)}
							<li style={`--i: ${i}`}>
								<span>{e.label}</span>
								<b>+{e.coins}</b>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="muted">{result.lab ? 'A lab puzzle, so no coins.' : 'Solved before, so no coins this time.'}</p>
				{/if}
				<div class="coins-row">
					<CoinChip coins={result.coins} />
				</div>
				<div class="row">
					<button type="button" class="btn" onclick={props.onQuit}>Menu</button>
					{#if props.onNext}
						<!-- svelte-ignore a11y_autofocus -->
						<button type="button" class="btn primary" onclick={props.onNext} autofocus>
							{props.nextLabel ?? 'Next'}
						</button>
					{/if}
				</div>
			</div>
		</div>
	{/if}
</div>
