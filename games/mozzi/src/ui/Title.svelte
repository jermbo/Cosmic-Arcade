<script lang="ts">
	import { bindVersionDoor } from '@arcade/app-life';
	import { APP_VERSION } from '../app/version.ts';
	import { autofocus } from './focus.ts';
	import type { SaveData } from '../app/save.ts';
	import { formatTime, liveStreak } from '../app/save.ts';
	import { levelOfDay } from '../core/daily.ts';
	import CoinChip from './CoinChip.svelte';
	import Icon from './Icon.svelte';
	import { LEVEL_INFO } from './menus.ts';
	import TitleMozzi from './TitleMozzi.svelte';

	interface Props {
		data: SaveData;
		today: string;
		onToday: () => void;
		onWeek: () => void;
		onPractice: () => void;
		onRecords: () => void;
		onRules: () => void;
		onShop: () => void;
		onSettings: () => void;
		/** Set when the browser offers to install the game as an app. */
		onInstall?: () => void;
	}

	let p: Props = $props();

	/** The logo: one tile per letter, in Mozzi's four colors. */
	const LOGO: [string, number][] = [
		['M', 0],
		['o', 1],
		['z', 2],
		['z', 3],
		['i', 0],
	];

	const id = $derived(`daily-${p.today}`);
	const done = $derived(p.data.finished[id]);
	const going = $derived(p.data.games[id]);
	const streak = $derived(liveStreak(p.data, p.today));
	let versionEl = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!versionEl) return;
		return bindVersionDoor(versionEl, APP_VERSION);
	});
</script>

<main class="screen title-screen" data-layer>
	<div class="title-corner">{#if p.onInstall}<button class="puff install" onclick={p.onInstall}><Icon name="download" size={18} /> Install</button>{/if}<CoinChip coins={p.data.coins} /><button class="puff tool" onclick={p.onSettings} aria-label="Settings"><Icon name="gear" /></button></div>
	<div class="title-top">
		<h1 class="logo" aria-label="Mozzi">{#each LOGO as [l, c], i}<span class="logo-tile k{c}" style:--i={String(i)} aria-hidden="true">{l}</span>{/each}</h1>
		<p class="tagline">A daily tile puzzle. Give every tile a number and a color.</p>
	</div>
	<TitleMozzi cheer={!!done} />
	<nav class="title-menu">
		<button class="btn btn-main btn-big" use:autofocus onclick={p.onToday}><Icon name="sun" size={26} /><span>Today’s window<small>{LEVEL_INFO[levelOfDay(p.today)].name} · {done ? `mended in ${formatTime(done.time)}` : going ? 'in progress' : 'new'}</small></span></button>
		<div class="menu-grid"><button class="btn" onclick={p.onWeek}><Icon name="calendar" /> This week</button><button class="btn" onclick={p.onPractice}><Icon name="shuffle" /> Practice</button><button class="btn" onclick={p.onShop}><Icon name="shop" /> Shop</button><button class="btn" onclick={p.onRecords}><Icon name="trophy" /> Records</button><button class="btn" onclick={p.onRules}><Icon name="book" /> How to play</button><a class="btn" href="../"><Icon name="back" /> Arcade</a></div>
		<p class="streak-line">Daily streak <b>{streak}</b>{#if p.data.streak.best > 0}<span class="muted"> · best {p.data.streak.best}</span>{/if}</p>
	</nav>
	<footer class="title-foot">
		<p class="arcade-version" bind:this={versionEl} role="status"></p>
	</footer>
</main>
