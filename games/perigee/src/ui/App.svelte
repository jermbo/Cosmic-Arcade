<!-- Screens, saving, settings, and the back button. -->
<script lang="ts">
	import { batterySaver, onBatterySaver, onSleep } from '@arcade/app-life';
	import { onMount } from 'svelte';
	import { listenToKeys, listenToSwipes } from '../app/controls.ts';
	import { moveFocus, onKeys } from '../app/input.ts';
	import { canInstall, isStandalone, promptInstall, setupPwa } from '../app/pwa.ts';
	import { finishRun, freshSave, load, type Result, type SaveData, store } from '../app/save.ts';
	import { Session } from '../app/session.ts';
	import { outfitOf } from '../core/gear.ts';
	import { type GoalView, viewGoal } from '../core/goals.ts';
	import type { WorldId } from '../core/types.ts';
	import { WORLD_IDS } from '../core/worlds.ts';
	import { sound } from '../sound/sound.ts';
	import GoalList from './GoalList.svelte';
	import Hud from './Hud.svelte';
	import Locker from './Locker.svelte';
	import PauseSheet from './PauseSheet.svelte';
	import ResultSheet from './ResultSheet.svelte';
	import SettingsSheet from './SettingsSheet.svelte';
	import Sheet from './Sheet.svelte';
	import Title from './Title.svelte';

	let data = $state.raw<SaveData>(load());
	let screen = $state<'loading' | 'title' | 'locker' | 'play' | 'result' | 'broken'>('loading');
	let sheet = $state<'none' | 'settings' | 'goals'>('none');
	let isPaused = $state(false);
	let hasPicture = $state(false);
	/** The goals with the numbers of the paused run. */
	let pausedGoals = $state.raw<GoalView[]>([]);
	let result = $state.raw<Result | null>(null);
	/** The world on the screen. The locker can show another one than the player picked. */
	let shownWorld = $state<WorldId>('ring');
	let canvas: HTMLCanvasElement;
	let session: Session | undefined;

	let isInstallable = $state(false);
	const checkInstall = () => (isInstallable = canInstall() && !isStandalone());

	const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
	let deviceIsCalm = $state(reducedMotion.matches);
	let savesBattery = $state(batterySaver());
	const settings = $derived(data.settings);
	const isCalm = $derived(savesBattery || settings.motion === 'calm' || (settings.motion === 'auto' && deviceIsCalm));
	const goals = $derived(data.goals.active.map((goal) => viewGoal(goal)));

	onMount(() => {
		setupPwa(checkInstall);
		const followDevice = () => (deviceIsCalm = reducedMotion.matches);
		reducedMotion.addEventListener('change', followDevice);
		const unlock = () => sound.unlock();
		window.addEventListener('pointerdown', unlock);
		window.addEventListener('keydown', unlock);
		window.addEventListener('resize', fit);
		const stops = [onBatterySaver((on) => (savesBattery = on)), onSleep(pause), onKeys(pressKey), listenToKeys((action) => session?.act(action) ?? false), trapBackButton()];
		openGame();
		return () => {
			stops.forEach((stop) => stop());
			reducedMotion.removeEventListener('change', followDevice);
			window.removeEventListener('pointerdown', unlock);
			window.removeEventListener('keydown', unlock);
			window.removeEventListener('resize', fit);
		};
	});

	function openGame() {
		try {
			session = new Session(canvas, outfitOf(data.worn), {
				onOver: (reason, stats) => {
					const finished = finishRun(data, shownWorld, reason, stats);
					update(finished.data);
					result = finished.result;
					screen = 'result';
				},
				onFirstPicture: () => (hasPicture = true),
				onLearned: (lesson) => update({ ...data, learned: [...data.learned, lesson] }),
			});
		} catch (error) {
			console.error(error);
			screen = 'broken';
			return;
		}
		// For checking the look by hand: perigee.skip(20) in the console.
		if (import.meta.env.DEV) Object.assign(window, { perigee: session });
		listenToSwipes(canvas, (action) => session!.act(action));
		session.setCalm(isCalm);
		session.setQuality(settings.quality);
		goHome();
		const other = WORLD_IDS.find((id) => id !== data.world)!;
		setTimeout(() => void session?.prepare(other), 900);
	}

	// Each effect follows only its own values, not every save.
	const { motionIsCalm, quality, vibration, soundLevel, musicLevel } = $derived({
		motionIsCalm: isCalm, quality: settings.quality, vibration: settings.vibration, soundLevel: settings.sound, musicLevel: settings.music,
	});
	$effect(() => session?.setCalm(motionIsCalm));
	$effect(() => session?.setQuality(quality));
	$effect(() => sound.setLevels(musicLevel, soundLevel));
	$effect(() => { sound.vibrates = vibration; });

	/** The back button steps back inside the game, never out of it. */
	function trapBackButton() {
		history.pushState({ perigee: true }, '');
		const onPop = () => {
			history.pushState({ perigee: true }, '');
			goBack();
		};
		window.addEventListener('popstate', onPop);
		return () => window.removeEventListener('popstate', onPop);
	}

	function pressKey(event: KeyboardEvent) {
		if (event.key === 'Escape' || (event.code === 'KeyP' && screen === 'play')) {
			event.preventDefault();
			return goBack();
		}
		if (screen === 'play' && !isPaused) return;
		const isOnButton = event.target instanceof HTMLButtonElement;
		if ((event.key === 'Enter' || event.key === ' ') && !isOnButton && sheet === 'none') return pressMain(event);
		const usesArrows = event.target instanceof HTMLSelectElement || (event.target instanceof HTMLInputElement && event.target.type === 'range');
		if (!event.key.startsWith('Arrow') || usesArrows) return;
		event.preventDefault();
		moveFocus(event.key.slice(5).toLowerCase() as 'up' | 'down' | 'left' | 'right');
	}

	/** Space or Enter does the main thing of the screen. A held key does nothing. */
	function pressMain(event: KeyboardEvent) {
		if (event.repeat || screen === 'locker') return;
		event.preventDefault();
		if (isPaused) resume();
		else run();
	}

	function goBack() {
		if (sheet !== 'none') sheet = 'none';
		else if (screen === 'play') { if (isPaused) resume(); else pause(); }
		else if (screen !== 'title') goHome();
	}

	function update(next: SaveData) {
		store(next);
		data = next;
	}

	const fit = () => session?.fit();

	function show(world: WorldId) {
		shownWorld = world;
		document.documentElement.dataset.world = world;
	}

	function goHome() {
		isPaused = false;
		screen = 'title';
		show(data.world);
		session?.wear(outfitOf(data.worn));
		session?.showDemo(data.world);
	}

	function pickWorld(world: WorldId) {
		if (world === data.world) return;
		sound.cue('tap');
		update({ ...data, world });
		show(world);
		session?.showDemo(world);
	}

	function openLocker() {
		sound.cue('tap');
		screen = 'locker';
		showInLocker(shownWorld);
	}

	function showInLocker(world: WorldId) {
		show(world);
		session?.showParade(world);
	}

	function openSheet(next: 'settings' | 'goals') {
		sound.cue('tap');
		sheet = next;
	}

	function run() {
		sound.cue('tap');
		isPaused = false;
		show(data.world);
		screen = 'play';
		session?.start(data.world, { levels: data.powers, learned: data.learned, goals: data.goals.active });
	}

	function pause() {
		if (!session?.pause()) return;
		const { stats } = session;
		pausedGoals = data.goals.active.map((goal) => viewGoal(goal, stats));
		isPaused = true;
	}

	function resume() {
		isPaused = false;
		session?.resume();
	}

	function wipe() {
		sheet = 'none';
		update(freshSave());
		goHome();
	}
</script>

<canvas class={['view', hasPicture && 'view--ready']} bind:this={canvas}></canvas>
<div class="app" data-screen={screen}>
	{#if screen === 'title'}
		<Title
			{data}
			onRun={run}
			onWorld={pickWorld}
			onLocker={openLocker}
			onGoals={() => openSheet('goals')}
			onSettings={() => openSheet('settings')}
			onInstall={isInstallable ? () => void promptInstall().then(checkInstall) : undefined}
		/>
	{:else if screen === 'locker'}
		<Locker {data} onSave={update} onTry={(outfit) => session?.wear(outfit)} onWorld={showInLocker} onBack={goHome} />
	{:else if screen === 'play'}
		{#if isPaused}<PauseSheet goals={pausedGoals} onResume={resume} onRestart={run} onSettings={() => openSheet('settings')} onLeave={goHome} />
		{:else}<Hud world={shownWorld} onPause={pause} />{/if}
	{:else if screen === 'result' && result}
		<ResultSheet {result} onAgain={run} onLocker={openLocker} onHome={goHome} />
	{:else if screen === 'broken'}
		<main class="broken"><h1>Perigee needs 3D graphics</h1><p>This browser can't start WebGL. Try another browser, or turn on hardware acceleration.</p></main>
	{/if}

	{#if sheet === 'settings'}
		<SettingsSheet {settings} onChange={(next) => update({ ...data, settings: next })} onClose={() => (sheet = 'none')} onWipe={wipe} />
	{:else if sheet === 'goals'}
		<Sheet title="Goals" onClose={() => (sheet = 'none')}>
			<GoalList {goals} />
			<p class="note">{data.goals.done ? `${data.goals.done} done so far. A finished goal makes room for a new one.` : 'Finish a goal to get its shards and a new goal.'}</p>
		</Sheet>
	{/if}
</div>
