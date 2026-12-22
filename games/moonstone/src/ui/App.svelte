<!-- Screens, saving, settings, and the back button. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { applyLooks } from '@arcade/cozy-kit/themes.js';
	import { audio } from '../app/audio.ts';
	import { moveFocus, onKeys } from '../app/input.ts';
	import { canInstall, isStandalone, promptInstall, setupPwa } from '../app/pwa.ts';
	import type { SaveData, Settings } from '../app/save.ts';
	import { finishGame, freshSave, load, store } from '../app/save.ts';
	import type { Game, Mode } from '../core/game.ts';
	import { newGame } from '../core/game.ts';
	import { feel } from '../feel/feel.svelte.ts';
	import Lab from '../lab/Lab.svelte';
	import { ROOMS } from '../feel/rooms.ts';
	import { temple } from '../feel/temple.svelte.ts';
	import Play from './Play.svelte';
	import Portal from './Portal.svelte';
	import PowerDefs from './PowerDefs.svelte';
	import Rules from './Rules.svelte';
	import SettingsSheet from './SettingsSheet.svelte';
	import StoneDefs from './StoneDefs.svelte';
	import Temple from './Temple.svelte';
	import Title from './Title.svelte';

	let data = $state.raw<SaveData>(load());
	let screen = $state<'title' | 'play' | 'rules' | 'lab'>('title');
	let settingsOpen = $state(false);
	let paused = $state(false);
	/** The game Play started from. Play keeps its own copy. */
	let playing = $state.raw<Game | null>(null);
	/** Goes up with each game, so Play starts fresh. */
	let playCount = $state(0);

	let installable = $state(false);
	const checkInstall = () => (installable = canInstall() && !isStandalone());
	onMount(() => setupPwa(checkInstall));

	const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
	let deviceIsCalm = $state(reducedMotion.matches);
	onMount(() => {
		const follow = () => (deviceIsCalm = reducedMotion.matches);
		reducedMotion.addEventListener('change', follow);
		return () => reducedMotion.removeEventListener('change', follow);
	});

	const settings = $derived(data.settings);
	const calm = $derived(settings.motion === 'reduced' || (settings.motion === 'auto' && deviceIsCalm));
	// Each effect follows only its own values, not every save.
	const theme = $derived(settings.theme);
	const style = $derived(settings.style);
	const haptics = $derived(settings.haptics);
	const soundLevel = $derived(settings.sound);
	const musicLevel = $derived(settings.music);

	// Before the screens, so they read the right colors when they start.
	$effect.pre(() => {
		applyLooks(theme, style);
		document.documentElement.dataset.place = feel.backdrop;
		document.documentElement.classList.toggle('calm', calm);
	});
	$effect.pre(() => {
		document.documentElement.dataset.room = ROOMS[temple.room].id;
	});
	$effect(() => {
		audio.haptics = haptics;
	});
	$effect(() => {
		audio.setLevels(soundLevel, musicLevel);
		audio.setMusic(musicLevel > 0);
	});

	$effect(() => {
		void feel.sound.room;
		void feel.sound.music;
		audio.followSet();
	});

	// Sound needs one tap or key first. Then music follows the setting.
	onMount(() => {
		const unlock = () => audio.unlock();
		window.addEventListener('pointerdown', unlock);
		window.addEventListener('keydown', unlock);
		return () => {
			window.removeEventListener('pointerdown', unlock);
			window.removeEventListener('keydown', unlock);
		};
	});

	// The back button steps back inside the game, never out of it.
	onMount(() => {
		history.pushState({ moonstone: true }, '');
		const onPop = () => {
			history.pushState({ moonstone: true }, '');
			goBack();
		};
		window.addEventListener('popstate', onPop);
		return () => window.removeEventListener('popstate', onPop);
	});

	onMount(() =>
		onKeys((event) => {
			if (event.key === 'Escape') {
				event.preventDefault();
				return goBack();
			}
			if (screen === 'play' && !paused && !settingsOpen) return;
			const usesArrows = event.target instanceof HTMLSelectElement || (event.target instanceof HTMLInputElement && event.target.type === 'range');
			if (!event.key.startsWith('Arrow') || usesArrows) return;
			event.preventDefault();
			moveFocus(event.key.slice(5).toLowerCase() as 'up' | 'down' | 'left' | 'right');
		}),
	);

	function update(next: SaveData) {
		store(next);
		data = next;
	}

	function goBack() {
		if (settingsOpen) return void (settingsOpen = false);
		if (screen !== 'play') return goHome();
		const inProgress = playing && data.games[playing.mode];
		if (paused) paused = false;
		else if (inProgress) paused = true;
		else goHome();
	}

	function open(next: 'rules' | 'lab') {
		audio.play('page');
		screen = next;
	}

	function goHome() {
		if (screen !== 'title') audio.play('page');
		paused = false;
		screen = 'title';
	}

	function play(mode: Mode, game = newGame(mode, Date.now())) {
		update({ ...data, games: { ...data.games, [mode]: game } });
		audio.play('page');
		playing = game;
		playCount++;
		paused = false;
		screen = 'play';
	}

	function finish(game: Game) {
		const finished = finishGame(data, game);
		update(finished.data);
		return finished.result;
	}

	const changeSettings = (next: Settings) => update({ ...data, settings: next });

	function wipe() {
		// Leave the game first, so it does not save itself again.
		playing = null;
		settingsOpen = false;
		goHome();
		update(freshSave());
	}
</script>

<StoneDefs />
<PowerDefs />
{#if feel.backdrop === 'temple'}<Temple {calm} showsRooms={screen !== 'play'} />{/if}
<Portal {calm} />
<div class="app">
	{#key screen === 'play' ? playCount : screen}
		<div class="screen-fade">
			{#if screen === 'title'}
				<Title
					{data}
					{calm}
					covered={settingsOpen}
					onPlay={(mode) => play(mode, data.games[mode])}
					onRules={() => open('rules')}
					onLab={() => open('lab')}
					onSettings={() => (settingsOpen = true)}
					onInstall={installable ? () => void promptInstall().then(checkInstall) : undefined}
				/>
			{:else if screen === 'rules'}
				<Rules onBack={goHome} />
			{:else if screen === 'lab'}
				<Lab {calm} looks={theme} muted={soundLevel <= 0} onBack={goHome} />
			{:else if playing}
				{@const mode = playing.mode}
				<Play
					initial={playing}
					{settings}
					best={data.best[mode]}
					{calm}
					{paused}
					covered={settingsOpen}
					onPause={(on) => (paused = on)}
					onSave={(game) => {
						// A wiped save stays wiped.
						if (playing) update({ ...data, games: { ...data.games, [mode]: game } });
					}}
					onFinish={finish}
					onAgain={() => play(mode)}
					onHome={goHome}
					onSettings={() => (settingsOpen = true)}
				/>
			{/if}
		</div>
	{/key}
	{#if settingsOpen}
		<SettingsSheet {settings} onChange={changeSettings} onClose={() => (settingsOpen = false)} onWipe={wipe} />
	{/if}
</div>
