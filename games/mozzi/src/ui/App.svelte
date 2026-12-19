<!-- Screens, saving, settings, and the back button. -->
<script lang="ts">
	import { every } from '@arcade/app-life';
	import { applyLooks } from '@arcade/cozy-kit/themes.js';
	import { onMount } from 'svelte';
	import { audio } from '../app/audio.ts';
	import { listenGamepad, listenKeys, moveFocus } from '../app/input.ts';
	import { canInstall, isStandalone, promptInstall, setupPwa } from '../app/pwa.ts';
	import type { GameSave, SaveData, Settings } from '../app/save.ts';
	import { buy, finish, freshSave, liveStreak, load, store } from '../app/save.ts';
	import type { Item } from '../app/shop.ts';
	import { dealShow } from '../app/wins.ts';
	import { dailyPuzzle, dateKey, practicePuzzle } from '../core/daily.ts';
	import type { Level, Puzzle } from '../core/types.ts';
	import { LEVEL_INFO, dayLabel } from './menus.ts';
	import Play from './Play.svelte';
	import Practice from './Practice.svelte';
	import Records from './Records.svelte';
	import Rules from './Rules.svelte';
	import SettingsModal from './SettingsModal.svelte';
	import Shop from './Shop.svelte';
	import Title from './Title.svelte';
	import Week from './Week.svelte';

	type Screen =
		| { name: 'title' }
		| { name: 'week' }
		| { name: 'practice' }
		| { name: 'records' }
		| { name: 'shop'; from: Screen }
		| { name: 'rules'; from: Screen }
		| { name: 'play'; puzzle: Puzzle; label: string; sub: string; day?: string; level?: Level; n?: number; from: 'title' | 'week' | 'practice' };
	type PlayScreen = Extract<Screen, { name: 'play' }>;

	let data = $state.raw<SaveData>(load());
	let screen = $state.raw<Screen>({ name: 'title' });
	let settingsOpen = $state(false);
	let backSignal = $state(0);
	let keysShown = $state(matchMedia('(pointer: fine)').matches);
	let playKey = $state(0);
	let today = $state(dateKey(new Date()));

	// Offline play and the Install button (shown only when the browser offers it).
	let installable = $state(false);
	onMount(() => setupPwa(() => (installable = canInstall() && !isStandalone())));

	const reduceOS = matchMedia('(prefers-reduced-motion: reduce)');
	let osCalm = $state(reduceOS.matches);
	onMount(() => {
		const fn = () => (osCalm = reduceOS.matches);
		reduceOS.addEventListener('change', fn);
		return () => reduceOS.removeEventListener('change', fn);
	});
	const calm = $derived(data.settings.motion === 'reduced' || (data.settings.motion === 'auto' && osCalm));

	// Looks live on <html>, so every screen, dialog and particle follows them.
	const theme = $derived(data.looks.theme);
	const style = $derived(data.settings.style);
	const tiles = $derived(data.looks.tiles);
	const colorShapes = $derived(data.settings.colorShapes);
	const bigText = $derived(data.settings.bigText);
	$effect(() => {
		const root = document.documentElement;
		applyLooks(theme, style);
		root.dataset.tiles = tiles;
		root.dataset.shapes = String(colorShapes);
		root.dataset.big = String(bigText);
		root.classList.toggle('calm', calm);
	});
	const soundPack = $derived(data.looks.sound);
	$effect(() => audio.setPack(soundPack));

	// The date can roll over while the game is open.
	// Paused in the background; checks once on return.
	onMount(() => every(30000, () => (today = dateKey(new Date())), { catchUp: true }));

	const update = (fn: (d: SaveData) => SaveData) => {
		const next = fn(data);
		store(next);
		data = next;
	};

	// Sound needs one tap or key first. Then music follows the setting.
	onMount(() => {
		const unlock = () => {
			audio.unlock();
			audio.setMusic(data.settings.music > 0);
		};
		window.addEventListener('pointerdown', unlock);
		window.addEventListener('keydown', unlock);
		return () => {
			window.removeEventListener('pointerdown', unlock);
			window.removeEventListener('keydown', unlock);
		};
	});
	const soundLevel = $derived(data.settings.sound);
	const musicLevel = $derived(data.settings.music);
	$effect(() => {
		audio.setLevels(soundLevel, musicLevel);
		audio.setMusic(musicLevel > 0);
	});

	// The back button steps back inside the game, never out of it.
	onMount(() => {
		history.pushState({ mozzi: true }, '');
		const onPop = () => {
			history.pushState({ mozzi: true }, '');
			goBack();
		};
		window.addEventListener('popstate', onPop);
		return () => window.removeEventListener('popstate', onPop);
	});

	function goBack() {
		const s = screen;
		if (settingsOpen) return void (settingsOpen = false);
		if (s.name === 'play') return void backSignal++;
		if (s.name === 'rules' || s.name === 'shop') return void (screen = s.from);
		if (s.name !== 'title') return void (screen = { name: 'title' });
	}

	const startDaily = (day: string, from: 'title' | 'week') => {
		audio.play('page');
		const puzzle = dailyPuzzle(day);
		screen = { name: 'play', puzzle, label: day === today ? 'Today’s window' : dayLabel(day), sub: `${day === today ? 'Today' : dayLabel(day)} · ${LEVEL_INFO[puzzle.level].name}`, day, from };
		playKey++;
	};
	const startPractice = (level: Level) => {
		audio.play('page');
		const n = data.practice[level];
		screen = { name: 'play', puzzle: practicePuzzle(level, n), label: `Practice #${n + 1}`, sub: LEVEL_INFO[level].name, level, n, from: 'practice' };
		playKey++;
	};

	const onFinish = (s: PlayScreen, f: { time: number; hints: number; shown: number }) => {
		const d = data;
		const res = finish(d, s.puzzle.id, s.puzzle.level, { ...f, on: today }, today, s.day);
		const { show, deck } = dealShow(d.winDeck);
		let next = { ...res.data, winDeck: deck };
		if (s.level && s.n !== undefined) next = { ...next, practice: { ...next.practice, [s.level]: Math.max(next.practice[s.level], s.n + 1) } };
		store(next);
		data = next;
		return {
			isBest: res.isBest,
			best: next.records[s.puzzle.level][0]?.time ?? null,
			streak: liveStreak(next, today),
			dailyToday: s.day === today,
			earned: res.earned,
			coins: next.coins,
			show,
		};
	};

	// Menu screens: arrows and the gamepad move between buttons.
	onMount(() => {
		const stopKeys = listenKeys((e) => {
			keysShown = true;
			if (screen.name === 'play' && !settingsOpen) return;
			if (e.target instanceof HTMLInputElement && e.target.type === 'range' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
			if (e.key.startsWith('Arrow')) {
				e.preventDefault();
				moveFocus(e.key.slice(5).toLowerCase() as 'up');
			} else if (e.key === 'Escape') {
				e.preventDefault();
				goBack();
			}
		});
		const stopPad = listenGamepad(
			(cmd) => {
				if (screen.name === 'play' && !settingsOpen) return;
				if (cmd === 'up' || cmd === 'down' || cmd === 'left' || cmd === 'right') {
					const el = document.activeElement;
					if (el instanceof HTMLInputElement && el.type === 'range' && (cmd === 'left' || cmd === 'right')) {
						el.value = String(Number(el.value) + (cmd === 'left' ? -0.1 : 0.1));
						el.dispatchEvent(new Event('input', { bubbles: true }));
						return;
					}
					moveFocus(cmd);
				} else if (cmd === 'a') (document.activeElement as HTMLElement | null)?.click();
				else if (cmd === 'b' || cmd === 'start') goBack();
			},
			() => (keysShown = true),
		);
		return () => {
			stopKeys();
			stopPad();
		};
	});

	const setSettings = (s: Settings) => update((d) => ({ ...d, settings: s }));

	const buyItem = (item: Item) => {
		const next = buy(data, item.id, item.price);
		if (!next) {
			audio.play('locked');
			return false;
		}
		audio.play('buy');
		const key = item.kind === 'theme' ? 'theme' : item.kind === 'tiles' ? 'tiles' : 'sound';
		update(() => ({ ...next, looks: { ...next.looks, [key]: item.id } }));
		return true;
	};
	const equipItem = (item: Item) => {
		audio.play('ui');
		const key = item.kind === 'theme' ? 'theme' : item.kind === 'tiles' ? 'tiles' : 'sound';
		update((d) => ({ ...d, looks: { ...d.looks, [key]: item.id } }));
	};

	/**
	 * The handlers for one game. They hold on to the screen they were made for, so the
	 * game can still save as it closes after the screen has changed.
	 */
	function playHandlers(s: PlayScreen) {
		return {
			onSave: (g: GameSave) => update((d) => ({ ...d, games: { ...d.games, [s.puzzle.id]: g } })),
			onFinish: (f: { time: number; hints: number; shown: number }) => onFinish(s, f),
			onQuit: () => (screen = s.from === 'week' ? { name: 'week' } : s.from === 'practice' ? { name: 'practice' } : { name: 'title' }),
			onNext: s.level ? () => startPractice(s.level!) : s.from === 'week' ? () => (screen = { name: 'week' }) : undefined,
			nextLabel: s.level ? 'Next window' : s.from === 'week' ? 'Back to the week' : undefined,
			onRules: () => (screen = { name: 'rules', from: s }),
		};
	}

	const fadeKey = $derived(screen.name === 'play' ? `play-${playKey}` : screen.name);
	const playScreen = $derived(screen.name === 'play' ? screen : null);
	const handlers = $derived(playScreen ? playHandlers(playScreen) : null);
</script>

<div class="app{calm ? ' calm' : ''}">
	{#key fadeKey}
		<div class="screen-fade">
			{#if screen.name === 'title'}
				<Title
					{data}
					{today}
					onToday={() => startDaily(today, 'title')}
					onWeek={() => (screen = { name: 'week' })}
					onPractice={() => (screen = { name: 'practice' })}
					onRecords={() => (screen = { name: 'records' })}
					onRules={() => (screen = { name: 'rules', from: screen })}
					onShop={() => (screen = { name: 'shop', from: screen })}
					onSettings={() => (settingsOpen = true)}
					onInstall={installable
						? () => {
								void promptInstall().then(() => (installable = canInstall() && !isStandalone()));
							}
						: undefined}
				/>
			{:else if screen.name === 'shop'}
				{@const from = screen.from}
				<Shop coins={data.coins} owned={data.owned} looks={data.looks} onBuy={buyItem} onUse={equipItem} onBack={() => (screen = from)} />
			{:else if screen.name === 'week'}
				<Week {data} {today} onPlay={(day) => startDaily(day, 'week')} onBack={() => (screen = { name: 'title' })} />
			{:else if screen.name === 'practice'}
				<Practice {data} onPlay={startPractice} onBack={() => (screen = { name: 'title' })} />
			{:else if screen.name === 'records'}
				<Records {data} {today} onBack={() => (screen = { name: 'title' })} />
			{:else if screen.name === 'rules'}
				{@const from = screen.from}
				<Rules onBack={() => (screen = from)} />
			{:else if playScreen && handlers}
				<Play
					puzzle={playScreen.puzzle}
					label={playScreen.label}
					sub={playScreen.sub}
					saved={data.games[playScreen.puzzle.id]}
					settings={data.settings}
					{calm}
					{keysShown}
					tutorial={!data.tutorialDone}
					onTutorialDone={() => update((d) => ({ ...d, tutorialDone: true }))}
					onSave={handlers.onSave}
					onFinish={handlers.onFinish}
					onQuit={handlers.onQuit}
					onNext={handlers.onNext}
					nextLabel={handlers.nextLabel}
					onSettings={() => (settingsOpen = true)}
					onRules={handlers.onRules}
					{backSignal}
					covered={settingsOpen}
				/>
			{/if}
		</div>
	{/key}
	{#if settingsOpen}
		<SettingsModal
			settings={data.settings}
			onChange={setSettings}
			onClose={() => (settingsOpen = false)}
			onShop={() => {
				// From a game too: the game saves as it closes, and Back returns to it.
				settingsOpen = false;
				screen = { name: 'shop', from: screen };
			}}
			onTutorial={() => {
				update((d) => ({ ...d, tutorialDone: false }));
				settingsOpen = false;
			}}
			onWipe={() => {
				const fresh = freshSave();
				store(fresh);
				data = fresh;
				settingsOpen = false;
				screen = { name: 'title' };
			}}
		/>
	{/if}
</div>
