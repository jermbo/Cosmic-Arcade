<!-- The board of the lab. It plays scenes, and it is a real board: you can swap on it too. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Game } from '../core/game.ts';
	import { newGame, playSwap } from '../core/game.ts';
	import { enterRoom, setMoonlight, temple } from '../feel/temple.svelte.ts';
	import { PHASE_COUNT, ROOM_COUNT } from '../core/rooms.ts';
	import Board from '../ui/Board.svelte';
	import { Stage } from '../ui/stage.svelte.ts';
	import Moon from '../ui/Moon.svelte';
	import type { SceneId } from './scenes.ts';
	import { findMoment } from './scenes.ts';

	interface LabStageProps {
		scene: SceneId;
		loops: boolean;
		calm: boolean;
		looks: string;
	}

	let { scene, loops, calm, looks }: LabStageProps = $props();

	/** The new board is shown this long before the swap, and the end this long before the next scene. */
	const LOOK_MS = 450;
	const LOOP_PAUSE_MS = 900;

	let game: Game = newGame('zen', Date.now());
	let stage = $state.raw(new Stage(game));
	/** Goes up with each new board, so the board starts clean. */
	let boardCount = $state(0);
	let playing = false;
	/** A scene asked for while another one plays: only the last one counts. */
	let asked = false;
	let gone = false;

	const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

	/** Plays the scene. While one is playing, it starts right after. */
	export async function play() {
		if (playing || stage.busy) return void (asked = true);
		playing = true;
		do {
			asked = false;
			await playOnce();
			if (loops && !asked && !gone) await wait(LOOP_PAUSE_MS);
		} while ((asked || loops) && !gone);
		playing = false;
	}

	/** Goes to the next phase of the moon, or to the next floor after the last one. */
	export async function goAhead() {
		if (playing || stage.busy) return;
		const phase = temple.phase + 1;
		if (phase === PHASE_COUNT) return flyOn();
		stage.tally.moon = (stage.tally.moonGoal * phase) / PHASE_COUNT;
		await stage.stepAhead(phase);
	}

	/** Flies to a room. */
	export async function visit(room: number) {
		if (!playing && !stage.busy) await stage.flyOn({ floor: room + 1, room });
	}

	async function flyOn() {
		await stage.flyOn({ floor: temple.floor + 1, room: (temple.room + 1) % ROOM_COUNT });
		stage.tally.moon = 0;
	}

	async function playOnce() {
		const moment = findMoment(scene, Math.floor(Math.random() * 2 ** 31));
		if (!moment) return;
		stage = new Stage(moment.game);
		boardCount++;
		await wait(LOOK_MS);
		if (gone) return;
		game = moment.played.game;
		await stage.show(moment.from, moment.to, moment.played.steps);
		if (!gone && game.moonsFilled > moment.game.moonsFilled) await flyOn();
	}

	async function swap(from: number, to: number) {
		if (playing || stage.busy) return;
		const played = playSwap(game, from, to);
		const moonsBefore = game.moonsFilled;
		if (played) game = played.game;
		await (played ? stage.show(from, to, played.steps) : stage.refuse(from, to));
		if (!gone && game.moonsFilled > moonsBefore) await flyOn();
		if (asked && !gone) void play();
	}

	$effect(() => setMoonlight(stage.moonlight));
	onMount(() => {
		enterRoom({ floor: 1, room: 0 });
		return () => (gone = true);
	});
</script>

<div class="lab-stage">
	<div class="lab-moon"><Moon lit={temple.light} glowing={stage.moonGlows} {calm} /></div>
	{#key boardCount}
		<Board {stage} hint={[]} {looks} {calm} locked={false} onSwap={swap} onTouch={() => {}} />
	{/key}
</div>
