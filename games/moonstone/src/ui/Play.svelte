<!-- One game on the screen: takes the swaps, runs the clock, gives hints and ends the game. -->
<script lang="ts">
	import { onSleep } from '@arcade/app-life';
	import { onMount, untrack } from 'svelte';
	import { audio } from '../app/audio.ts';
	import { Clock } from '../app/clock.svelte.ts';
	import type { Result, Settings } from '../app/save.ts';
	import type { Game } from '../core/game.ts';
	import { addSeconds, playSwap } from '../core/game.ts';
	import { findMoves } from '../core/matches.ts';
	import { phaseAt, spotAfter } from '../core/rooms.ts';
	import type { Step } from '../core/types.ts';
	import { ROOMS } from '../feel/rooms.ts';
	import { enterRoom, setMoonlight, temple } from '../feel/temple.svelte.ts';
	import Board from './Board.svelte';
	import EndSheet from './EndSheet.svelte';
	import Icon from './Icon.svelte';
	import PauseSheet from './PauseSheet.svelte';
	import Phases from './Phases.svelte';
	import Sky from './Sky.svelte';
	import { Stage } from './stage.svelte.ts';

	interface PlayProps {
		initial: Game;
		settings: Settings;
		best: number;
		calm: boolean;
		paused: boolean;
		/** The settings are open on top. */
		covered: boolean;
		onPause: (paused: boolean) => void;
		onSave: (game: Game) => void;
		onFinish: (game: Game) => Result;
		onAgain: () => void;
		onHome: () => void;
		onSettings: () => void;
	}

	let props: PlayProps = $props();

	const HINT_AFTER_MS = 7000;
	const END_PAUSE_MS = 700;

	// Play keeps its own copy of the game: it is made again for each new one.
	// svelte-ignore state_referenced_locally
	let game = $state.raw<Game>(props.initial);
	// svelte-ignore state_referenced_locally
	const stage = new Stage(props.initial);
	// svelte-ignore state_referenced_locally
	const clock = new Clock(props.initial.timeLeft, () => endGame("Time's up"));
	const isTimed = $derived(game.mode === 'timed');

	/** The clock waits for the first swap. */
	let started = $state(false);
	let ended = $state(false);
	let reason = $state('');
	let result = $state.raw<Result | null>(null);
	let hint = $state.raw<number[]>([]);
	/** Goes up with each touch, so the wait for a hint starts again. */
	let touches = $state(0);
	let bonus = $state.raw<{ id: number; seconds: number } | null>(null);
	let left = false;

	stage.onBonusSeconds = (seconds) => {
		clock.add(seconds);
		bonus = { id: (bonus?.id ?? 0) + 1, seconds };
	};

	// A saved game starts in its own room, with the light it had.
	untrack(() => {
		enterRoom(spotAfter(game.moonsFilled), phaseAt(stage.moonlight));
		setMoonlight(stage.moonlight);
	});
	$effect(() => setMoonlight(stage.moonlight));

	const stopped = $derived(ended || props.paused || props.covered);

	// The clock runs only while the player can move: long chains cost no time.
	$effect(() => {
		if (isTimed && started && !stopped && !stage.busy) clock.run();
		else clock.hold();
	});

	$effect(() => {
		void touches;
		void game;
		hint = [];
		if (!props.settings.hints || stopped || stage.busy) return;
		const timer = setTimeout(() => {
			const moves = findMoves(game.board);
			hint = moves[Math.floor(Math.random() * moves.length)] ?? [];
		}, HINT_AFTER_MS);
		return () => clearTimeout(timer);
	});

	onMount(() => {
		const stopListening = onSleep(() => {
			if (!isTimed || ended) return;
			saveTime();
			if (started) props.onPause(true);
		});
		return () => {
			stopListening();
			left = true;
			saveTime();
			clock.hold();
		};
	});

	/** Keeps the time left in the save when the player leaves. */
	function saveTime() {
		if (!isTimed || ended || stage.busy) return;
		clock.hold();
		props.onSave({ ...game, timeLeft: clock.left });
	}

	const secondsWon = (steps: Step[]) => steps.reduce((sum, step) => sum + (step.type === 'clear' ? step.bonusSeconds : 0), 0);

	async function swap(from: number, to: number) {
		if (stopped || stage.busy) return;
		const moonsBefore = game.moonsFilled;
		const played = playSwap(game, from, to);
		if (!played) return stage.refuse(from, to);
		clock.hold();
		started = true;
		game = { ...played.game, timeLeft: addSeconds(clock.left, secondsWon(played.steps)) };
		if (!game.over) props.onSave(game);
		await stage.show(from, to, played.steps);
		if (!game.over && !left && game.moonsFilled > moonsBefore) await stage.flyOn(spotAfter(game.moonsFilled));
		if (game.over) endGame('No moves left');
	}

	function endGame(why: string) {
		if (ended) return;
		ended = true;
		reason = why;
		clock.hold();
		props.onPause(false);
		// Paid at once, even if the player leaves before the sheet opens.
		const finished = props.onFinish({ ...game, over: true });
		if (left) return;
		setTimeout(() => {
			result = finished;
			audio.play('end');
			if (finished.coins) audio.play('coin', { delay: 1.5 });
		}, END_PAUSE_MS);
	}
</script>

<main class="play">
	<header class="bar">
		<button type="button" class="icon-btn" onclick={props.onHome} aria-label="Save and go home"><Icon name="back" /></button>
		<Phases phase={temple.phase} note={isTimed && !started ? 'The clock starts at your first swap' : `Floor ${temple.floor} · ${ROOMS[temple.room].name}`} />
		<button type="button" class="icon-btn" onclick={() => props.onPause(true)} disabled={ended} aria-label="Pause"><Icon name="pause" /></button>
	</header>
	<div class="play-area">
		<div class="play-layout">
			<Sky tally={stage.tally} moonGlows={stage.moonGlows} calm={props.calm} best={props.best} timeLeft={isTimed ? clock.left : null} {bonus} />
			<Board {stage} {hint} looks={props.settings.theme} calm={props.calm} locked={stopped} onSwap={swap} onTouch={() => touches++} />
		</div>
	</div>
	{#if result}
		<EndSheet {result} {reason} calm={props.calm} onAgain={props.onAgain} onHome={props.onHome} />
	{:else if props.paused && !props.covered}
		<PauseSheet onResume={() => props.onPause(false)} onSettings={props.onSettings} onEnd={() => endGame('Well played')} onHome={props.onHome} />
	{/if}
</main>
