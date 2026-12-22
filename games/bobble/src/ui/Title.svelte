<script lang="ts">
	import { bindVersionDoor } from '@arcade/app-life';
	import { APP_VERSION } from '../app/version.ts';
	import type { SaveData } from '../app/save.ts';
	import { LEVEL_NAME } from '../app/save.ts';
	import type { Paint } from '../app/shop.ts';
	import Boat from './Boat.svelte';
	import CoinChip from './CoinChip.svelte';
	import Hero from './Hero.svelte';
	import Icon from './Icon.svelte';
	import RivalFace from './RivalFace.svelte';

	interface TitleProps {
		data: SaveData;
		paint: Paint;
		calm: boolean;
		onContinue: () => void;
		onNew: () => void;
		onRules: () => void;
		onShop: () => void;
		onSettings: () => void;
		onInstall?: () => void;
	}

	let props: TitleProps = $props();
	const data = $derived(props.data);
	const g = $derived(data.game);
	let versionEl = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!versionEl) return;
		return bindVersionDoor(versionEl, APP_VERSION);
	});
</script>

<main class="menu title">
	<div class="top-row">
		<CoinChip coins={data.coins} />
		<button type="button" class="icon-btn" onclick={props.onSettings} aria-label="Settings"><Icon name="gear" /></button>
	</div>
	<div class="hero">
		<!-- The logo: the two b's sit on the water, and the o is a striped life ring that bobs. -->
		<h1 class="logo" aria-label="Bobble"><span aria-hidden="true">B<span class="logo-ring"></span>bble</span></h1>
		<p class="tagline">Hide your boats. Read the ripples.</p>
		<Hero paint={props.paint} calm={props.calm} />
	</div>

	{#if g}
		<button type="button" class="big-card continue" onclick={props.onContinue}>
			<span class="big-face"><RivalFace level={g.level} size={54} /></span>
			<span class="big-text">
				<span class="eyebrow">Continue</span>
				<b>Vs {LEVEL_NAME[g.level]}</b>
				<span class="muted">Shot {g.shots.you} · You sank {g.seas.rival.sunk.length}, lost {g.seas.you.sunk.length}</span>
			</span>
			<Icon name="play" />
		</button>
	{/if}

	<button type="button" class={`big-card new${g ? ' quiet' : ''}`} onclick={props.onNew}>
		<span class="big-face"><span class="big-boat"><Boat id="sailboat" dir="h" paint={props.paint} /></span></span>
		<span class="big-text">
			<b>New game</b>
			<span class="muted">Easy, Medium or Hard rival</span>
		</span>
		<Icon name="play" />
	</button>

	<nav class="menu-grid">
		<button type="button" class="tile-btn" onclick={props.onShop}>
			<Icon name="shop" />
			<b>Shop</b>
			<span>Themes and paint</span>
		</button>
		<button type="button" class="tile-btn" onclick={props.onRules}>
			<Icon name="book" />
			<b>How to play</b>
			<span>Ripples and charms</span>
		</button>
	</nav>

	<footer class="title-foot">
		<div class="foot-row">
			{#if props.onInstall}
				<button type="button" class="btn ghost" onclick={props.onInstall}><Icon name="download" size={18} /> Install</button>
			{/if}
			<a class="btn ghost" href="../"><Icon name="home" size={18} /> Arcade</a>
		</div>
		<p class="arcade-version" bind:this={versionEl} role="status"></p>
	</footer>
</main>
