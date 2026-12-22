<!-- The Clock run: solve boards before time runs out. -->
<script lang="ts" module>
	import type { Earning } from '../app/shop.ts';

	export interface ClockResult {
		earned: Earning[];
		isBest: boolean;
		coins: number;
	}
</script>

<script lang="ts">
	import { every, onLife } from '@arcade/app-life';
	import { untrack } from 'svelte';
	import { audio } from '../app/audio.ts';
	import { dev } from '../app/dev.svelte.ts';
	import type { Paths } from '../app/game.ts';
	import { answerFrames, emptyPaths, progress } from '../app/game.ts';
	import type { Settings } from '../app/save.ts';
	import { formatTime } from '../app/save.ts';
	import type { Looks } from '../app/shop.ts';
	import { CLOCK, clockBoard, clockSize } from '../core/endless.ts';
	import Earned from './Earned.svelte';
	import Icon from './Icon.svelte';
	import RunBoard from './RunBoard.svelte';
	import type { TintMood } from './Tint.svelte';
	import Tint from './Tint.svelte';

	interface ClockProps {
		looks: Looks;
		settings: Settings;
		/** Today's clock: the day (YYYY-MM-DD). Its boards are the same for everyone that day. */
		daily?: string;
		/** The best run: all time, or of the day for Today's clock. */
		best: number;
		covered: boolean;
		backSignal: number;
		onFinish: (boards: number) => ClockResult;
		onSettings: () => void;
		onExit: () => void;
	}

	let { looks, settings, daily, best, covered, backSignal, onFinish, onSettings, onExit }: ClockProps = $props();

	type Frame = ReturnType<typeof answerFrames>[number];

	let run = $state(untrack(() => (daily ? `daily-${daily}` : String(Date.now()))));
	let phase = $state<'ready' | 'run' | 'reveal' | 'over'>('ready');
	let n = $state(0);
	/** Counts runs, so each run starts on clean boards (Today's clock reuses its boards). */
	let attempt = $state(0);
	/** The time left, as shown. While the clock runs, the real time left comes from leftNow(). */
	let left = $state(CLOCK.startMs);
	let bonus = $state.raw<{ ms: number; key: number } | null>(null);
	let result = $state.raw<(ClockResult & { boards: number; ranOut: boolean; last: { linked: number; total: number } | null }) | null>(null);
	let drawing = $state(-1);
	let cheer = $state(false);
	let show = $state.raw<{ paths: Paths; pulse: number; color: number } | null>(null);
	const size = $derived(clockSize(n));
	const p = $derived(clockBoard(run, n));
	// Make the next board early, so it is ready the moment this one is solved.
	$effect(() => {
		const r = run;
		const next = n + 1;
		const id = window.setTimeout(() => clockBoard(r, next), 200);
		return () => clearTimeout(id);
	});

	/** The lines on the current board, as they last settled. */
	let drawn: { id: string; paths: Paths } = { id: '', paths: [] };
	let frames: Frame[] = [];

	const record = (ranOut: boolean) => {
		// A board solved just now counts, even while the next one is still on its way.
		const boards = n + (cheer ? 1 : 0);
		const mine = drawn.id === p.id ? drawn.paths : emptyPaths(p);
		const pr = progress(p, mine);
		result = { ...onFinish(boards), boards, ranOut, last: ranOut ? { linked: pr.linked, total: pr.total } : null };
		return mine;
	};
	const showResults = () => {
		phase = 'over';
		audio.play('solve');
		audio.duck(3);
	};
	/** Back during a run: it ends at once. */
	const end = () => {
		record(false);
		showResults();
	};
	/** Time ran out: the answer to the last board draws itself in, then the results. */
	const timeUp = () => {
		const mine = record(true);
		frames = answerFrames(p, mine);
		if (!frames.length) return showResults();
		phase = 'reveal';
	};
	const skip = () => {
		const last = frames[frames.length - 1];
		if (last) show = { paths: last.paths, pulse: -1, color: -1 };
		showResults();
	};

	// The answer draws one square at a time, each line with its own tune.
	$effect(() => {
		if (phase !== 'reveal') return;
		const list = frames;
		const stepMs = Math.max(28, Math.min(70, 2600 / list.length));
		let i = 0;
		let timer = 0;
		const tick = () => {
			if (i >= list.length) {
				timer = window.setTimeout(showResults, 1400);
				return;
			}
			const f = list[i++];
			show = { paths: f.paths, pulse: f.linked ? f.color : -1, color: f.color };
			audio.step(f.color, f.length);
			if (f.linked) audio.play('link');
			timer = window.setTimeout(tick, f.linked ? stepMs + 180 : stepMs);
		};
		timer = window.setTimeout(tick, 550);
		return () => clearTimeout(timer);
	});

	/** How often the clock on screen updates: a few times a second is smooth enough. */
	const CLOCK_TICK_MS = 250;

	// The clock counts real time from a timestamp, so a late tick never loses time.
	// `endsAt` is the moment (performance.now()) the clock reaches zero; 0 while it stands still.
	let endsAt = 0;
	const leftNow = () => (endsAt ? Math.max(0, endsAt - performance.now()) : left);
	const startClock = () => {
		if (!endsAt) endsAt = performance.now() + left;
	};
	const stopClock = () => {
		left = leftNow();
		endsAt = 0;
	};

	// The clock: it stops while a dialog is open or the game is out of view.
	// Dev mode can freeze it (the lab's Tools).
	$effect(() => {
		if (phase !== 'run' || covered || dev.freezeClock) return;
		untrack(startClock);
		const stopLife = onLife((asleep) => (asleep ? stopClock() : startClock()));
		const stopTick = every(CLOCK_TICK_MS, () => (left = leftNow()));
		return () => {
			stopTick();
			stopLife();
			stopClock();
		};
	});
	$effect(() => {
		if (phase === 'run' && left <= 0) untrack(timeUp);
	});

	// Back: during a run it ends the run; while the answer draws it skips; otherwise it leaves.
	const firstBack = untrack(() => backSignal);
	$effect(() => {
		if (backSignal === firstBack) return;
		untrack(() => {
			if (phase === 'run') end();
			else if (phase === 'reveal') skip();
			else onExit();
		});
	});

	const solved = () => {
		const add = CLOCK.bonusMs(size);
		bonus = { ms: add, key: Date.now() };
		if (endsAt) endsAt += add;
		else left += add;
		left = leftNow();
		cheer = true;
		window.setTimeout(() => {
			if (!cheer) return;
			cheer = false;
			if (phase === 'run') n = n + 1;
		}, 700);
	};

	const again = () => {
		// Today's clock keeps its boards; a free run gets new ones.
		if (!daily) run = String(Date.now());
		n = 0;
		attempt++;
		cheer = false;
		endsAt = 0;
		left = CLOCK.startMs;
		result = null;
		show = null;
		phase = 'run';
		audio.play('page');
	};

	const low = $derived(phase === 'run' && left < 10_000);
	const mood: TintMood = $derived(phase === 'reveal' ? 'wow' : cheer ? 'happy' : low ? 'wow' : drawing >= 0 ? 'draw' : 'idle');
	const title = $derived(daily ? 'Today’s clock' : 'Clock run');
</script>

<div class="play endless-play">
	<header class="bar">
		<button type="button" class="icon-btn" onclick={() => (phase === 'run' ? end() : phase === 'reveal' ? skip() : onExit())} aria-label={phase === 'run' ? 'End the run' : 'Back'}>
			<Icon name="back" />
		</button>
		<div class="bar-title">
			<b>{title}</b>
			<span>Board {n + 1} · {size}×{size}</span>
		</div>
		<span class="score-chip" aria-label={`${n} boards solved`}>
			{n}
		</span>
		<button type="button" class="icon-btn" onclick={onSettings} aria-label="Settings">
			<Icon name="gear" />
		</button>
	</header>

	<div class={`clock-face${low ? ' low' : ''}${phase === 'reveal' ? ' out' : ''}`}>
		<Tint {mood} color={phase === 'reveal' ? (show?.color ?? -1) : drawing} size={42} />
		<b aria-live="off">{formatTime(left)}</b>
		{#if phase === 'reveal'}
			<span class="clock-note">Here’s how it goes</span>
		{:else if bonus}
			{#key bonus.key}
				<span class="clock-bonus">+{bonus.ms / 1000}s</span>
			{/key}
		{/if}
		<div class="clock-bar" aria-hidden="true">
			<i style={`transform: scaleX(${Math.min(1, left / CLOCK.startMs).toFixed(3)})`}></i>
		</div>
	</div>

	{#key `${p.id}:${attempt}`}
		<RunBoard
			{p}
			{looks}
			{settings}
			onChange={(paths) => (drawn = { id: p.id, paths })}
			onSolved={solved}
			onDrawing={(c) => (drawing = c)}
			show={phase === 'reveal' || (phase === 'over' && show) ? show : null}
			onSkip={phase === 'reveal' ? skip : undefined}
		/>
	{/key}

	{#if phase === 'ready'}
		<div class="sheet-back">
			<div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
				<Tint mood="wow" color={4} size={56} />
				<h2>{title}</h2>
				{#if daily}
					<p>Everyone gets the same boards today. Play as often as you like. Your best run counts, and solving a board keeps your daily streak.</p>
				{:else}
					<p>You start with {CLOCK.startMs / 1000} seconds. Each board you solve adds time. Every two boards, the board grows.</p>
				{/if}
				{#if best > 0}
					<p class="badge">{daily ? 'Best today' : 'Best'}: {best} boards</p>
				{/if}
				<div class="row">
					<button type="button" class="btn" onclick={onExit}>Back</button>
					<!-- svelte-ignore a11y_autofocus -->
					<button type="button" class="btn primary" onclick={again} autofocus>Start</button>
				</div>
			</div>
		</div>
	{/if}

	{#if phase === 'over' && result}
		<div class="sheet-back">
			<div class="sheet results" role="dialog" aria-modal="true" aria-label="Run over">
				<Tint mood="happy" color={result.isBest ? 2 : -1} size={60} />
				<h2>{result.ranOut ? 'Time’s up!' : 'Run over'}</h2>
				<div class="stats two">
					<div>
						<span>Boards</span>
						<b>{result.boards}</b>
					</div>
					{#if daily}
						<div>
							<span>Best today</span>
							<b>{Math.max(best, result.boards)}</b>
						</div>
					{:else}
						<div>
							<span>Biggest</span>
							<b>{result.boards ? `${clockSize(result.boards - 1)}×${clockSize(result.boards - 1)}` : '–'}</b>
						</div>
					{/if}
				</div>
				{#if result.last && result.last.linked > 0}
					<p class="close-call">So close: {result.last.linked} of {result.last.total} lines on the last board.</p>
				{/if}
				{#if result.isBest && result.boards > 0}<p class="badge">{daily ? 'New best today' : 'New best run'}</p>{/if}
				<Earned earned={result.earned} coins={result.coins} />
				<div class="row">
					<button type="button" class="btn" onclick={onExit}>Menu</button>
					<!-- svelte-ignore a11y_autofocus -->
					<button type="button" class="btn primary" onclick={again} autofocus>Again</button>
				</div>
			</div>
		</div>
	{/if}
</div>
