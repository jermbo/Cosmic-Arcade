<!-- Screens, saving, settings, and the back button. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { applyLooks } from '@arcade/cozy-kit/themes.js';
	import { audio } from '../app/audio.ts';
	import { moveFocus, useKeys } from '../app/input.ts';
	import { canInstall, isStandalone, promptInstall, setupPwa } from '../app/pwa.ts';
	import type { SaveData, Settings } from '../app/save.ts';
	import { buy, finishGame, freshSave, load, store } from '../app/save.ts';
	import type { Item } from '../app/shop.ts';
	import { LOOK_KEY, paintOf } from '../app/shop.ts';
	import type { GameState } from '../core/game.ts';
	import { newGame } from '../core/game.ts';
	import { randomFleet } from '../core/rules.ts';
	import NewGame from './NewGame.svelte';
	import Place from './Place.svelte';
	import Play from './Play.svelte';
	import Rules from './Rules.svelte';
	import SettingsModal from './SettingsModal.svelte';
	import Shop from './Shop.svelte';
	import Title from './Title.svelte';

	type Screen = { name: 'title' } | { name: 'new' } | { name: 'place' } | { name: 'play' } | { name: 'shop'; from: Screen } | { name: 'rules'; from: Screen };

	let data = $state.raw<SaveData>(load());
	let screen = $state.raw<Screen>({ name: 'title' });
	let settingsOpen = $state(false);
	let playKey = $state(0);
	/** The game Play started from. Play keeps its own copy, so its end sheet stays after the save clears. */
	let playing = $state.raw<GameState | null>(null);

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
	$effect(() => {
		applyLooks(theme, style);
		document.documentElement.classList.toggle('calm', calm);
	});
	const haptics = $derived(data.settings.haptics);
	$effect(() => {
		audio.haptics = haptics;
	});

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
	const sound = $derived(data.settings.sound);
	const music = $derived(data.settings.music);
	$effect(() => {
		audio.setLevels(sound, music);
		audio.setMusic(music > 0);
	});

	// The back button steps back inside the game, never out of it.
	onMount(() => {
		history.pushState({ bobble: true }, '');
		const onPop = () => {
			history.pushState({ bobble: true }, '');
			goBack();
		};
		window.addEventListener('popstate', onPop);
		return () => window.removeEventListener('popstate', onPop);
	});

	function goBack() {
		const s = screen;
		if (settingsOpen) return void (settingsOpen = false);
		if (s.name === 'rules' || s.name === 'shop') return void (screen = s.from);
		if (s.name === 'place') return void (screen = { name: 'new' });
		// A game is saved after every shot, so leaving it is safe.
		if (s.name !== 'title') screen = { name: 'title' };
	}

	const toPlace = () => {
		audio.play('page');
		screen = { name: 'place' };
	};

	const setSail = (fleet: GameState['seas']['you']['fleet']) => {
		const g = newGame(data.setup.level, fleet, randomFleet());
		update((d) => ({ ...d, game: g }));
		playing = g;
		audio.play('splash');
		playKey += 1;
		screen = { name: 'play' };
	};

	useKeys((e) => {
		const name = screen.name;
		if ((name === 'play' || name === 'place') && !settingsOpen) {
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
	});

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

	const paint = $derived(paintOf(data.looks.paint));
	const screenKey = $derived(screen.name === 'play' ? `play-${playKey}` : screen.name);
</script>

<div class={`app${calm ? ' calm' : ''}`}>
	{#key screenKey}
		<div class="screen-fade">
			{#if screen.name === 'title'}
				<Title
					{data}
					{paint}
					{calm}
					onContinue={() => {
						audio.play('page');
						playing = data.game;
						playKey += 1;
						screen = { name: 'play' };
					}}
					onNew={() => (screen = { name: 'new' })}
					onRules={() => (screen = { name: 'rules', from: screen })}
					onShop={() => (screen = { name: 'shop', from: screen })}
					onSettings={() => (settingsOpen = true)}
					onInstall={installable ? () => void promptInstall().then(() => (installable = canInstall() && !isStandalone())) : undefined}
				/>
			{:else if screen.name === 'new'}
				<NewGame {data} onPick={(level) => update((d) => ({ ...d, setup: { ...d.setup, level } }))} onNext={toPlace} onBack={() => (screen = { name: 'title' })} />
			{:else if screen.name === 'place'}
				<Place level={data.setup.level} {paint} coins={data.coins} {calm} onReady={setSail} onBack={() => (screen = { name: 'new' })} />
			{:else if screen.name === 'shop'}
				{@const from = screen.from}
				<Shop coins={data.coins} owned={data.owned} looks={data.looks} onBuy={buyItem} onUse={useItem} onBack={() => (screen = from)} />
			{:else if screen.name === 'rules'}
				{@const from = screen.from}
				<Rules onBack={() => (screen = from)} />
			{:else if screen.name === 'play' && playing}
				<Play
					initial={playing}
					settings={data.settings}
					{paint}
					{calm}
					coins={data.coins}
					covered={settingsOpen}
					onSave={(g: GameState) => update((d) => ({ ...d, game: g }))}
					onFinish={(g) => {
						const r = finishGame(data, g);
						update(() => r.data);
						return { won: g.winner === 'you', earned: r.earned, total: r.total, coins: r.data.coins, newBest: r.newBest };
					}}
					onQuit={() => (screen = { name: 'title' })}
					onAgain={toPlace}
					onNewGame={() => (screen = { name: 'new' })}
					onSettings={() => (settingsOpen = true)}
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
				settingsOpen = false;
				const cur = screen.name;
				screen = { name: 'shop', from: cur === 'play' || cur === 'place' ? { name: 'title' } : screen };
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
