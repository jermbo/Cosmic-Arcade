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
	import { tileSetById } from '../app/tiles.ts';
	import { newGame } from '../core/game.ts';
	import { headStart } from '../core/lab.ts';
	import type { Game, ModeId } from '../core/types.ts';
	import Lab from './Lab.svelte';
	import Play from './Play.svelte';
	import Rules from './Rules.svelte';
	import SettingsSheet from './SettingsSheet.svelte';
	import Shop from './Shop.svelte';
	import Title from './Title.svelte';

	type Screen = 'title' | 'play' | 'shop' | 'rules' | 'lab';

	let data = $state.raw<SaveData>(load());
	let screen = $state<Screen>('title');
	let settingsOpen = $state(false);
	/** The game Play starts from. Play keeps its own copy after that. */
	let starting = $state.raw<Game | null>(null);
	/** Counts the games opened, so each one gets a fresh play screen. */
	let playKey = $state(0);
	let play = $state<{ closeTop: () => boolean } | null>(null);

	const update = (next: SaveData) => {
		data = next;
		store(next);
	};

	// Offline play and the Install button (shown only when the browser offers it).
	let installable = $state(false);
	const checkInstall = () => (installable = canInstall() && !isStandalone());
	onMount(() => setupPwa(checkInstall));

	const reduceOS = matchMedia('(prefers-reduced-motion: reduce)');
	let osCalm = $state(reduceOS.matches);
	onMount(() => {
		const changed = () => (osCalm = reduceOS.matches);
		reduceOS.addEventListener('change', changed);
		return () => reduceOS.removeEventListener('change', changed);
	});
	const calm = $derived(data.settings.motion === 'reduced' || (data.settings.motion === 'auto' && osCalm));

	// Looks live on <html>, so every screen and dialog follows them.
	const theme = $derived(data.looks.theme);
	const style = $derived(data.settings.style);
	const set = $derived(tileSetById(data.looks.tiles));
	$effect(() => {
		applyLooks(theme, style);
		document.documentElement.classList.toggle('calm', calm);
	});

	// Sound needs one tap or key first. Then music follows the setting.
	const { sound, music, haptics } = $derived(data.settings);
	$effect(() => {
		audio.haptics = haptics;
		audio.setLevels(sound, music);
		audio.setMusic(music > 0);
	});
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
		history.pushState({ inside: true }, '');
		const onPop = () => {
			history.pushState({ inside: true }, '');
			goBack();
		};
		window.addEventListener('popstate', onPop);
		return () => window.removeEventListener('popstate', onPop);
	});

	function goBack() {
		if (settingsOpen) settingsOpen = false;
		else if (screen === 'play' && play?.closeTop()) return;
		else screen = 'title';
	}

	useKeys((e) => {
		if (e.key === 'Escape') {
			e.preventDefault();
			goBack();
			return;
		}
		// Play has its own keys.
		if ((screen === 'play' && !settingsOpen) || !e.key.startsWith('Arrow')) return;
		if (e.target instanceof HTMLSelectElement) return;
		if (e.target instanceof HTMLInputElement && e.target.type === 'range' && /Left|Right/.test(e.key)) return;
		e.preventDefault();
		moveFocus(e.key.slice(5).toLowerCase() as 'up');
	});

	const keepGame = (game: Game) => update({ ...data, games: { ...data.games, [game.mode]: game } });

	function open(game: Game) {
		audio.play('ui');
		starting = game;
		playKey += 1;
		screen = 'play';
	}

	/** Goes on with the saved board of a mode, or starts one. */
	const playMode = (mode: ModeId) => open(data.games[mode] ?? newGame(mode));

	function finish(game: Game, again: boolean) {
		const before = data.coins;
		update(finishGame(data, game));
		if (data.coins > before) audio.play('coin');
		if (again) open(newGame(game.mode));
		else screen = 'title';
	}

	const wear = (item: Item) => update({ ...data, looks: { ...data.looks, [item.kind]: item.id } });

	function buyItem(item: Item): boolean {
		const next = buy(data, item.id, item.price);
		if (!next) {
			audio.play('blocked');
			return false;
		}
		audio.play('buy');
		data = next;
		wear(item);
		return true;
	}

	function wipe() {
		update(freshSave());
		settingsOpen = false;
		screen = 'title';
	}
</script>

<div class={`app on-${screen}`}>
	{#key screen === 'play' ? playKey : screen}
		<div class="screen-fade">
			{#if screen === 'title'}
				<Title
					{data}
					{set}
					onPlay={playMode}
					onRules={() => (screen = 'rules')}
					onShop={() => (screen = 'shop')}
					onSettings={() => (settingsOpen = true)}
					onLab={() => (screen = 'lab')}
					onInstall={installable ? () => void promptInstall().then(checkInstall) : undefined}
				/>
			{:else if screen === 'shop'}
				<Shop
					coins={data.coins}
					owned={data.owned}
					looks={data.looks}
					onBuy={buyItem}
					onUse={(item) => {
						audio.play('ui');
						wear(item);
					}}
					onBack={goBack}
				/>
			{:else if screen === 'rules'}
				<Rules {set} onBack={goBack} />
			{:else if screen === 'lab'}
				<Lab {set} onStart={(mode) => open(headStart(mode))} onCoins={() => update({ ...data, coins: data.coins + 500 })} onBack={goBack} />
			{:else if starting}
				<Play
					bind:this={play}
					initial={starting}
					best={data.best[starting.mode].score}
					{set}
					{calm}
					covered={settingsOpen}
					onSave={keepGame}
					onFinish={finish}
					onQuit={() => (screen = 'title')}
					onSettings={() => (settingsOpen = true)}
				/>
			{/if}
		</div>
	{/key}
	{#if settingsOpen}
		<SettingsSheet
			settings={data.settings}
			onChange={(settings: Settings) => update({ ...data, settings })}
			onClose={() => (settingsOpen = false)}
			onShop={() => {
				settingsOpen = false;
				screen = 'shop';
			}}
			onWipe={wipe}
		/>
	{/if}
</div>
