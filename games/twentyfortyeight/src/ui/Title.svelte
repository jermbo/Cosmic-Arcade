<script lang="ts">
	import { bindVersionDoor, secretKnock } from '@arcade/app-life';
	import type { SaveData } from '../app/save.ts';
	import type { TileSet } from '../app/tiles.ts';
	import { APP_VERSION } from '../app/version.ts';
	import { MODES } from '../core/modes.ts';
	import type { Mode } from '../core/modes.ts';
	import type { ModeId } from '../core/types.ts';
	import CoinChip from './CoinChip.svelte';
	import { pretty } from './format.ts';
	import Icon from './Icon.svelte';
	import MiniTile from './MiniTile.svelte';
	import ModeArt from './ModeArt.svelte';

	interface TitleProps {
		data: SaveData;
		set: TileSet;
		onPlay: (mode: ModeId) => void;
		onRules: () => void;
		onShop: () => void;
		onSettings: () => void;
		onLab: () => void;
		onInstall?: () => void;
	}

	let { data, set, onPlay, onRules, onShop, onSettings, onLab, onInstall }: TitleProps = $props();

	/** The digits of the logo, and the tile each one borrows its color from. */
	const LOGO = [
		{ text: '2', value: 8 },
		{ text: '0', value: 16 },
		{ text: '4', value: 32 },
		{ text: '8', value: 2048 },
	];

	const knock = secretKnock(() => onLab());

	/** The small line on a mode card. */
	function status(mode: Mode): string {
		const saved = data.games[mode.id];
		if (saved) return `Playing · ${pretty(saved.score)}`;
		const best = data.best[mode.id].score;
		return best ? `Best · ${pretty(best)}` : mode.blurb;
	}
</script>

<main class="menu title">
	<div class="top-row">
		<CoinChip coins={data.coins} />
		<button type="button" class="icon-btn" onclick={onSettings} aria-label="Settings"><Icon name="gear" /></button>
	</div>

	<div class="title-body">
		<div class="hero">
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
			<h1 class="logo" aria-label="2048" onclick={knock}>
				{#each LOGO as { text, value }, i (i)}<span class="logo-tile" style:--i={i} aria-hidden="true"><MiniTile {value} {text} {set} /></span>{/each}
			</h1>
			<p class="tagline">Slide them together. Then try it with a twist.</p>
		</div>

		<nav class="modes" aria-label="Modes">
			{#each MODES as mode (mode.id)}
				<button type="button" class={`mode-card${data.games[mode.id] ? ' playing' : ''}`} onclick={() => onPlay(mode.id)}>
					<ModeArt mode={mode.id} {set} />
					<b>{mode.name}</b>
					<span>{status(mode)}</span>
				</button>
			{/each}
		</nav>

		<div class="row title-links">
			<button type="button" class="btn" onclick={onShop}><Icon name="shop" size={18} /> Shop</button>
			<button type="button" class="btn" onclick={onRules}><Icon name="book" size={18} /> How to play</button>
		</div>
	</div>

	<footer class="title-foot">
		<div class="foot-row">
			{#if onInstall}
				<button type="button" class="btn ghost" onclick={onInstall}><Icon name="download" size={18} /> Install</button>
			{/if}
			<a class="btn ghost" href="../"><Icon name="home" size={18} /> Arcade</a>
		</div>
		<p class="arcade-version" role="status" {@attach (line) => bindVersionDoor(line, APP_VERSION)}></p>
	</footer>
</main>
