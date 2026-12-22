<!-- Screens, saving, settings, and the back button. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { applyLooks } from '@arcade/cozy-kit/themes.js';
	import { audio } from '../app/audio.ts';
	import type { GameState } from '../app/game.ts';
	import { newGame } from '../app/game.ts';
	import { moveFocus, onKeys } from '../app/input.ts';
	import { canInstall, isStandalone, promptInstall, setupPwa } from '../app/pwa.ts';
	import type { SaveData, Settings } from '../app/save.ts';
	import { buy, finishGame, freshSave, load, spend, store } from '../app/save.ts';
	import type { Item } from '../app/shop.ts';
	import { LOOK_KEY } from '../app/shop.ts';
	import { DARK, LIGHT } from '../core/rules.ts';
	import NewGame from './NewGame.svelte';
	import Play from './Play.svelte';
	import Rules from './Rules.svelte';
	import SettingsModal from './SettingsModal.svelte';
	import Shop from './Shop.svelte';
	import Title from './Title.svelte';

	type Screen = { name: 'title' } | { name: 'new' } | { name: 'play' } | { name: 'shop'; from: Screen } | { name: 'rules'; from: Screen };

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

	// Each effect follows only its own values, not every save.
	const theme = $derived(data.looks.theme);
	const style = $derived(data.settings.style);
	const pack = $derived(data.looks.sound);
	const haptics = $derived(data.settings.haptics);
	const soundLevel = $derived(data.settings.sound);
	const musicLevel = $derived(data.settings.music);

	// Looks live on <html>, so every screen and dialog follows them.
	$effect(() => {
		applyLooks(theme, style);
		document.documentElement.classList.toggle('calm', calm);
	});
	$effect(() => {
		audio.setPack(pack);
	});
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
	$effect(() => {
		audio.setLevels(soundLevel, musicLevel);
		audio.setMusic(musicLevel > 0);
	});

	// The back button steps back inside the game, never out of it.
	onMount(() => {
		history.pushState({ flippity: true }, '');
		const onPop = () => {
			history.pushState({ flippity: true }, '');
			goBack();
		};
		window.addEventListener('popstate', onPop);
		return () => window.removeEventListener('popstate', onPop);
	});

	function goBack() {
		const s = screen;
		if (settingsOpen) return void (settingsOpen = false);
		if (s.name === 'rules' || s.name === 'shop') return void (screen = s.from);
		// A game is saved after every move, so leaving it is safe.
		if (s.name !== 'title') screen = { name: 'title' };
	}

	const startGame = () => {
		const s = data.setup;
		const g = newGame(s.size, s.opponent, s.first ? DARK : LIGHT);
		update((d) => ({ ...d, game: g }));
		playing = g;
		audio.play('page');
		playKey++;
		screen = { name: 'play' };
	};

	onMount(() =>
		onKeys((e) => {
			if (screen.name === 'play' && !settingsOpen) {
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

	const fadeKey = $derived(screen.name === 'play' ? `play-${playKey}` : screen.name);
</script>

<div class={`app${calm ? ' calm' : ''}${settingsOpen ? ' covered' : ''}`}>
	{#key fadeKey}
		<div class="screen-fade">
			{#if screen.name === 'title'}
				<Title
					{data}
					{calm}
					covered={settingsOpen}
					onContinue={() => {
						audio.play('page');
						playing = data.game;
						playKey++;
						screen = { name: 'play' };
					}}
					onNew={() => (screen = { name: 'new' })}
					onRules={() => (screen = { name: 'rules', from: screen })}
					onShop={() => (screen = { name: 'shop', from: screen })}
					onSettings={() => (settingsOpen = true)}
					onInstall={installable ? () => void promptInstall().then(() => (installable = canInstall() && !isStandalone())) : undefined}
				/>
			{:else if screen.name === 'new'}
				<NewGame {data} onChange={(s) => update((d) => ({ ...d, setup: s }))} onStart={startGame} onBack={() => (screen = { name: 'title' })} />
			{:else if screen.name === 'shop'}
				{@const from = screen.from}
				<Shop pips={data.pips} owned={data.owned} looks={data.looks} onBuy={buyItem} onUse={useItem} onBack={() => (screen = from)} />
			{:else if screen.name === 'rules'}
				{@const from = screen.from}
				<Rules onBack={() => (screen = from)} />
			{:else if screen.name === 'play' && playing}
				<Play
					initial={playing}
					settings={data.settings}
					stoneLook={data.looks.stone}
					{calm}
					pips={data.pips}
					covered={settingsOpen}
					onSave={(g: GameState) => update((d) => ({ ...d, game: g }))}
					onSpend={(price) => {
						const next = spend(data, price);
						if (!next) return false;
						update(() => next);
						return true;
					}}
					onFinish={(g) => {
						const r = finishGame(data, g);
						update(() => r.data);
						return { outcome: r.outcome, winner: r.winner, dark: r.dark, light: r.light, earned: r.earned, total: r.total, pips: r.data.pips };
					}}
					onQuit={() => (screen = { name: 'title' })}
					onAgain={startGame}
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
				screen = { name: 'shop', from: screen.name === 'play' ? { name: 'title' } : screen };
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
