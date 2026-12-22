<!-- Screens, saving, settings, and the back button. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { applyLooks } from '@arcade/cozy-kit/themes.js';
	import { every } from '@arcade/app-life';
	import { audio } from '../app/audio.ts';
	import { setDev } from '../app/dev.svelte.ts';
	import { listenKeys, moveFocus } from '../app/input.ts';
	import { canInstall, isStandalone, promptInstall, setupPwa } from '../app/pwa.ts';
	import type { GameSave, SaveData, Settings } from '../app/save.ts';
	import { buy, catchUp, finish, finishClock, finishDailyClock, freshSave, liveStreak, load, newTrip, roadStop, store } from '../app/save.ts';
	import type { Item } from '../app/shop.ts';
	import { LEVEL_NAME, LOOK_KEY } from '../app/shop.ts';
	import { dailyPuzzle, dateKey, practicePuzzle } from '../core/daily.ts';
	import type { Level, Puzzle } from '../core/types.ts';
	import ClockRun from './ClockRun.svelte';
	import EndlessMenu from './EndlessMenu.svelte';
	import Lab from './Lab.svelte';
	import { dayLabel } from './menus.ts';
	import Play from './Play.svelte';
	import Postcards from './Postcards.svelte';
	import Practice from './Practice.svelte';
	import RoadTrip from './RoadTrip.svelte';
	import Rules from './Rules.svelte';
	import SettingsModal from './SettingsModal.svelte';
	import Shop from './Shop.svelte';
	import Title from './Title.svelte';
	import Week from './Week.svelte';

	type Screen =
		| { name: 'title' }
		| { name: 'week' }
		| { name: 'practice' }
		| { name: 'endless' }
		| { name: 'clock'; daily?: string }
		| { name: 'road' }
		| { name: 'postcards' }
		| { name: 'shop'; from: Screen }
		| { name: 'rules'; from: Screen }
		| { name: 'lab' }
		| { name: 'play'; puzzle: Puzzle; label: string; sub: string; day?: string; level?: Level; n?: number; from: 'title' | 'week' | 'practice' | 'lab' };
	type PlayScreen = Extract<Screen, { name: 'play' }>;

	let data = $state.raw<SaveData>(load());
	let screen = $state.raw<Screen>({ name: 'title' });
	let settingsOpen = $state(false);
	let backSignal = $state(0);
	let keysShown = $state(false);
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

	// Looks live on <html>, so every screen and dialog follows them.
	const theme = $derived(data.looks.theme);
	const style = $derived(data.settings.style);
	const soundPack = $derived(data.looks.sound);
	const soundLevel = $derived(data.settings.sound);
	const musicLevel = $derived(data.settings.music);
	$effect(() => {
		applyLooks(theme, style);
		document.documentElement.classList.toggle('calm', calm);
	});
	$effect(() => {
		audio.setPack(soundPack);
	});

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
	$effect(() => {
		audio.setLevels(soundLevel, musicLevel);
		audio.setMusic(musicLevel > 0);
	});

	// The back button steps back inside the game, never out of it.
	onMount(() => {
		history.pushState({ hueway: true }, '');
		const onPop = () => {
			history.pushState({ hueway: true }, '');
			goBack();
		};
		window.addEventListener('popstate', onPop);
		return () => window.removeEventListener('popstate', onPop);
	});

	function goBack() {
		const s = screen;
		if (settingsOpen) return (settingsOpen = false);
		if (s.name === 'play' || s.name === 'clock') return backSignal++;
		if (s.name === 'road' || s.name === 'postcards') return (screen = { name: 'endless' });
		if (s.name === 'rules' || s.name === 'shop') return (screen = s.from);
		if (s.name !== 'title') return (screen = { name: 'title' });
	}

	const startDaily = (day: string, from: 'title' | 'week') => {
		audio.play('page');
		const puzzle = dailyPuzzle(day);
		const name = day === today ? 'Today' : dayLabel(day);
		screen = { name: 'play', puzzle, label: day === today ? 'Today’s puzzle' : dayLabel(day), sub: `${name} · ${LEVEL_NAME[puzzle.level]} · ${puzzle.w}×${puzzle.h}`, day, from };
		playKey++;
	};
	const startClock = (daily?: string) => {
		audio.play('page');
		screen = { name: 'clock', daily };
	};
	const startPractice = (level: Level) => {
		audio.play('page');
		const n = data.practice[level];
		const puzzle = practicePuzzle(level, n);
		screen = { name: 'play', puzzle, label: `Practice #${n + 1}`, sub: `${LEVEL_NAME[level]} · ${puzzle.w}×${puzzle.h}`, level, n, from: 'practice' };
		playKey++;
	};

	const onFinish = (s: PlayScreen, f: { time: number; hints: number; moves: number; perfect: boolean }) => {
		// A puzzle from the lab: no coins, records or streak.
		if (s.from === 'lab') return { isBest: false, best: null, streak: liveStreak(data, today), dailyToday: false, earned: [], coins: data.coins, lab: true };
		const d = data;
		const res = finish(d, s.puzzle.id, s.puzzle.level, { ...f, on: today }, today, s.day);
		let next = res.data;
		if (s.level && s.n !== undefined) next = { ...next, practice: { ...next.practice, [s.level]: Math.max(next.practice[s.level], s.n + 1) } };
		store(next);
		data = next;
		if (res.earned.length) window.setTimeout(() => audio.play('coin'), 1600);
		return {
			isBest: res.isBest,
			best: next.records[s.puzzle.level][0]?.time ?? null,
			streak: liveStreak(next, today),
			dailyToday: s.day === today,
			earned: res.earned,
			coins: next.coins,
		};
	};

	/** Saves a game in progress. Bound to its puzzle, so it still works as the play screen closes. */
	const saveGame = (id: string) => (g: GameSave) => update((d) => ({ ...d, games: { ...d.games, [id]: g } }));

	// Menu screens: arrows move between buttons.
	onMount(() =>
		listenKeys((e) => {
			if (e.key.startsWith('Arrow') || e.key === ' ' || e.key === 'Tab') keysShown = true;
			if (['play', 'clock', 'road'].includes(screen.name) && !settingsOpen) {
				if (e.key === 'Escape') goBack();
				return;
			}
			if (e.target instanceof HTMLInputElement && e.target.type === 'range' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
			if (e.target instanceof HTMLSelectElement) return;
			if (e.key.startsWith('Arrow')) {
				e.preventDefault();
				moveFocus(e.key.slice(5).toLowerCase() as 'up');
			} else if (e.key === 'Escape') {
				e.preventDefault();
				goBack();
			}
		}),
	);

	const setSettings = (s: Settings) => update((d) => ({ ...d, settings: s }));

	const buyItem = (item: Item) => {
		const next = buy(data, item.id, item.price);
		if (!next) {
			audio.play('blocked');
			return false;
		}
		audio.play('buy');
		update(() => ({ ...next, looks: { ...next.looks, [LOOK_KEY[item.kind]]: item.id } }));
		return true;
	};
	const useItem = (item: Item) => {
		audio.play('ui');
		update((d) => ({ ...d, looks: { ...d.looks, [LOOK_KEY[item.kind]]: item.id } }));
	};

	const leavePlay = (s: PlayScreen) =>
		(screen = s.from === 'week' ? { name: 'week' } : s.from === 'practice' ? { name: 'practice' } : s.from === 'lab' ? { name: 'lab' } : { name: 'title' });

	const openLab = () => {
		setDev({ on: true });
		audio.play('solve');
		screen = { name: 'lab' };
	};

	const screenKey = $derived(screen.name === 'play' ? `play-${playKey}` : screen.name);
</script>

<div class={`app${calm ? ' calm' : ''}`}>
	{#key screenKey}
		<div class="screen-fade">
			{#if screen.name === 'title'}
				{@const from = screen}
				<Title
					{data}
					{today}
					onToday={() => startDaily(today, 'title')}
					onTodayClock={() => startClock(today)}
					onLab={openLab}
					onWeek={() => (screen = { name: 'week' })}
					onPractice={() => (screen = { name: 'practice' })}
					onEndless={() => (screen = { name: 'endless' })}
					onRules={() => (screen = { name: 'rules', from })}
					onShop={() => (screen = { name: 'shop', from })}
					onSettings={() => (settingsOpen = true)}
					onInstall={installable ? () => void promptInstall().then(() => (installable = canInstall() && !isStandalone())) : undefined}
				/>
			{:else if screen.name === 'shop'}
				{@const from = screen.from}
				<Shop coins={data.coins} owned={data.owned} looks={data.looks} onBuy={buyItem} onUse={useItem} onBack={() => (screen = from)} />
			{:else if screen.name === 'week'}
				<Week {data} {today} onPlay={(day) => startDaily(day, 'week')} onBack={() => (screen = { name: 'title' })} />
			{:else if screen.name === 'endless'}
				<EndlessMenu
					endless={data.endless}
					onClock={() => startClock()}
					onRoad={() => {
						audio.play('page');
						screen = { name: 'road' };
					}}
					onNewTrip={() => {
						update(newTrip);
						audio.play('page');
						screen = { name: 'road' };
					}}
					onPostcards={() => (screen = { name: 'postcards' })}
					onBack={() => (screen = { name: 'title' })}
				/>
			{:else if screen.name === 'postcards'}
				<Postcards endless={data.endless} onBack={() => (screen = { name: 'endless' })} />
			{:else if screen.name === 'clock'}
				{@const day = screen.daily}
				{#key day ?? 'free'}
					<ClockRun
						looks={data.looks}
						settings={data.settings}
						daily={day}
						best={day ? (data.endless.clockDays[day] ?? 0) : data.endless.clockBest}
						covered={settingsOpen}
						{backSignal}
						onFinish={(boards) => {
							const res = day ? finishDailyClock(data, day, boards, today) : finishClock(data, boards);
							store(res.data);
							data = res.data;
							if (res.earned.length) window.setTimeout(() => audio.play('coin'), 900);
							return { earned: res.earned, isBest: res.isBest, coins: res.data.coins };
						}}
						onSettings={() => (settingsOpen = true)}
						onExit={() => (screen = day ? { name: 'title' } : { name: 'endless' })}
					/>
				{/key}
			{:else if screen.name === 'road'}
				<RoadTrip
					endless={data.endless}
					coins={data.coins}
					looks={data.looks}
					settings={data.settings}
					onSave={(paths) => update((d) => ({ ...d, endless: { ...d.endless, paths } }))}
					onStop={(leg) => {
						const res = roadStop(data, leg);
						store(res.data);
						data = res.data;
						return { earned: res.earned, coins: res.data.coins, places: res.places };
					}}
					onCatchUp={() => {
						const res = catchUp(data);
						if (!res.places.length) return { places: [], earned: [] };
						store(res.data);
						data = res.data;
						return { places: res.places, earned: res.earned };
					}}
					onNewTrip={() => {
						update(newTrip);
						audio.play('page');
					}}
					onPostcards={() => (screen = { name: 'postcards' })}
					onSettings={() => (settingsOpen = true)}
					onExit={() => (screen = { name: 'endless' })}
				/>
			{:else if screen.name === 'lab'}
				<Lab
					{data}
					{today}
					onPlay={(puzzle, code) => {
						audio.play('page');
						screen = { name: 'play', puzzle, label: 'Lab puzzle', sub: `${code} · ${puzzle.w}×${puzzle.h}`, from: 'lab' };
						playKey++;
					}}
					onUpdate={update}
					onBack={() => (screen = { name: 'title' })}
				/>
			{:else if screen.name === 'practice'}
				<Practice {data} onPlay={startPractice} onBack={() => (screen = { name: 'title' })} />
			{:else if screen.name === 'rules'}
				{@const from = screen.from}
				<Rules onBack={() => (screen = from)} />
			{:else if screen.name === 'play'}
				{@const s = screen}
				<Play
					puzzle={s.puzzle}
					label={s.label}
					sub={s.sub}
					saved={s.from === 'lab' ? undefined : data.games[s.puzzle.id]}
					settings={data.settings}
					looks={data.looks}
					{calm}
					{keysShown}
					tutorial={!data.tutorialDone}
					onTutorialDone={() => update((d) => ({ ...d, tutorialDone: true }))}
					onSave={s.from === 'lab' ? () => {} : saveGame(s.puzzle.id)}
					onFinish={(f) => onFinish(s, f)}
					onQuit={() => leavePlay(s)}
					onNext={s.level ? () => startPractice(s.level!) : s.from === 'week' ? () => (screen = { name: 'week' }) : undefined}
					nextLabel={s.level ? 'Next puzzle' : s.from === 'week' ? 'Back to the week' : undefined}
					onSettings={() => (settingsOpen = true)}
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
				// From a game too: the game saves as it closes.
				settingsOpen = false;
				screen = { name: 'shop', from: ['play', 'clock', 'road'].includes(screen.name) ? { name: 'title' } : screen };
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
