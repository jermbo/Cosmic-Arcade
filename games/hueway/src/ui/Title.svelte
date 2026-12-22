<script lang="ts">
	import { bindVersionDoor } from '@arcade/app-life';
	import { APP_VERSION } from '../app/version.ts';
	import { dev, secretDoor } from '../app/dev.svelte.ts';
	import type { SaveData } from '../app/save.ts';
	import { formatTime, liveStreak } from '../app/save.ts';
	import { LEVEL_NAME } from '../app/shop.ts';
	import { levelOfDay } from '../core/daily.ts';
	import CoinChip from './CoinChip.svelte';
	import Icon from './Icon.svelte';
	import Logo from './Logo.svelte';
	import { dayLabel, sizeText } from './menus.ts';
	import TitleTint from './TitleTint.svelte';

	interface TitleProps {
		data: SaveData;
		today: string;
		onToday: () => void;
		onWeek: () => void;
		onPractice: () => void;
		onRules: () => void;
		onShop: () => void;
		onSettings: () => void;
		onInstall?: () => void;
		onEndless: () => void;
		onTodayClock: () => void;
		/** The lab: opened by the secret door (tap the logo 7 times). */
		onLab: () => void;
	}

	let props: TitleProps = $props();

	const data = $derived(props.data);
	const today = $derived(props.today);
	const level = $derived(levelOfDay(today));
	const id = $derived(`daily-${today}`);
	const done = $derived(data.finished[id]);
	const going = $derived(data.games[id]);
	const streak = $derived(liveStreak(data, today));
	const clockBest = $derived(data.endless.clockDays[today]);
	const clockPlayed = $derived(clockBest !== undefined);
	const knock = secretDoor(() => props.onLab());
	let versionEl = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!versionEl) return;
		return bindVersionDoor(versionEl, APP_VERSION);
	});
</script>

<main class="menu title">
	<div class="top-row">
		<CoinChip coins={data.coins} />
		<button type="button" class="icon-btn" onclick={props.onSettings} aria-label="Settings">
			<Icon name="gear" />
		</button>
	</div>
	<div class="hero">
		<TitleTint cheer={!!done} />
		<!-- Word-mark door to the lab (the Hueway name only, not the hero art). -->
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="logo-door" onclick={knock}><Logo /></div>
		<p class="tagline">Join every color. Fill every square.</p>
	</div>

	<button type="button" class={`today-card${done ? ' done' : ''}`} onclick={props.onToday}>
		<span class="today-top">
			<span class="eyebrow">Today · {dayLabel(today)}</span>
			{#if streak > 0}<span class="streak">{streak}-day streak</span>{/if}
		</span>
		<span class="today-main">
			<b>{LEVEL_NAME[level]}</b>
			<span class="size">{sizeText(level)}</span>
		</span>
		<span class="today-cta">{done ? `Solved in ${formatTime(done.time)} · Play again` : going ? 'Continue' : 'Play'}</span>
	</button>

	<button type="button" class={`clock-today${clockPlayed ? ' played' : ''}`} onclick={props.onTodayClock}>
		<span class="ct-art" aria-hidden="true">
			<svg viewBox="0 0 60 60">
				<circle cx="30" cy="32" r="22" class="ma-face" />
				<path d="M30 32 L30 18 M30 32 L40 38" class="ma-hand" />
				<rect x="25" y="4" width="10" height="6" rx="3" class="ma-face" />
			</svg>
		</span>
		<span class="ct-text">
			<b>Today’s clock</b>
			<span>{clockPlayed ? `Best today: ${clockBest} board${clockBest === 1 ? '' : 's'}` : 'Same boards for all today'}</span>
		</span>
		<span class="ct-go">{clockPlayed ? 'Again' : 'Play'}</span>
	</button>

	<nav class="menu-grid">
		<button type="button" class="tile-btn" onclick={props.onWeek}>
			<Icon name="calendar" />
			<b>This week</b>
			<span>Catch up</span>
		</button>
		<button type="button" class="tile-btn" onclick={props.onPractice}>
			<Icon name="grid" />
			<b>Practice</b>
			<span>Any size</span>
		</button>
		<button type="button" class="tile-btn" onclick={props.onEndless}>
			<Icon name="infinity" />
			<b>Endless</b>
			<span>Clock or road</span>
		</button>
		<button type="button" class="tile-btn" onclick={props.onShop}>
			<Icon name="shop" />
			<b>Shop</b>
			<span>Looks and sounds</span>
		</button>
	</nav>

	<footer class="title-foot">
		<div class="foot-row">
			<button type="button" class="btn ghost" onclick={props.onRules}>
				<Icon name="book" size={18} /> How to play
			</button>
			{#if props.onInstall}
				<button type="button" class="btn ghost" onclick={props.onInstall}>
					<Icon name="download" size={18} /> Install
				</button>
			{/if}
			{#if dev.on}
				<button type="button" class="btn ghost" onclick={props.onLab}>
					<Icon name="flask" size={18} /> Lab
				</button>
			{/if}
			<a class="btn ghost" href="../">
				<Icon name="home" size={18} /> Arcade
			</a>
		</div>
		<p class="arcade-version" bind:this={versionEl} role="status"></p>
	</footer>
</main>
