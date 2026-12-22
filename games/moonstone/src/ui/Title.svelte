<script lang="ts">
	import { bindVersionDoor, secretKnock } from '@arcade/app-life';
	import { onMount } from 'svelte';
	import { ambient } from '../app/ambient.svelte.ts';
	import { formatScore, MODE_INFO } from '../app/modes.ts';
	import type { SaveData } from '../app/save.ts';
	import { APP_VERSION } from '../app/version.ts';
	import type { Mode } from '../core/game.ts';
	import { MODES } from '../core/game.ts';
	import { enterRoom, setMoonlight } from '../feel/temple.svelte.ts';
	import type { Stone } from '../core/types.ts';
	import CoinChip from './CoinChip.svelte';
	import Icon from './Icon.svelte';
	import Moon from './Moon.svelte';
	import PieceArt from './PieceArt.svelte';

	interface TitleProps {
		data: SaveData;
		calm: boolean;
		/** A dialog is over the title, so its motion is not seen. */
		covered: boolean;
		onPlay: (mode: Mode) => void;
		onRules: () => void;
		/** Opens the lab: with the button in dev, or with seven quick taps on the logo. */
		onLab: () => void;
		onSettings: () => void;
		onInstall?: () => void;
	}

	let { data, calm, covered, onPlay, onRules, onLab, onSettings, onInstall }: TitleProps = $props();

	/** Stones that float around the moon: where, how big and how tilted. */
	const FLOATERS: { stone: Stone; x: number; y: number; size: number; tilt: number }[] = [
		{ stone: 'amber', x: 3, y: 10, size: 17, tilt: -12 },
		{ stone: 'amethyst', x: 10, y: 66, size: 18, tilt: 4 },
		{ stone: 'sapphire', x: 0, y: 42, size: 14, tilt: -4 },
		{ stone: 'garnet', x: 20, y: -4, size: 12, tilt: 10 },
		{ stone: 'copper', x: 77, y: 2, size: 18, tilt: 6 },
		{ stone: 'jade', x: 72, y: 74, size: 12, tilt: -8 },
		{ stone: 'rose', x: 83, y: 42, size: 17, tilt: 8 },
	];

	const floats = $derived(!calm && !covered && ambient.on);
	let version: HTMLElement;
	$effect(() => bindVersionDoor(version, APP_VERSION));
	// The title has a full moon, so the temple is awake.
	onMount(() => {
		enterRoom({ level: 1, room: 0 });
		setMoonlight(1, true);
	});
	let logo: HTMLElement;
	onMount(() => logo.addEventListener('click', secretKnock(() => onLab())));

	function note(mode: Mode): string {
		const saved = data.games[mode];
		if (saved) return `Keep playing · ${formatScore(saved.score)}`;
		const best = data.best[mode];
		return best ? `Best ${formatScore(best)}` : MODE_INFO[mode].blurb;
	}
</script>

<main class="menu title">
	<div class="top-row">
		<CoinChip coins={data.coins} />
		<button type="button" class="icon-btn" onclick={onSettings} aria-label="Settings"><Icon name="gear" /></button>
	</div>
	<div class="title-layout">
		<div class="hero">
			<div class="hero-sky" class:floats>
				{#each FLOATERS as floater, index (floater.stone)}
					<span class="floater" style:left="{floater.x}%" style:top="{floater.y}%" style:width="{floater.size}%" style:--tilt="{floater.tilt}deg" style:--wait="{index * -0.9}s">
						<PieceArt stone={floater.stone} />
					</span>
				{/each}
				<div class="hero-moon"><Moon lit={1} calm /></div>
			</div>
			<h1 class="logo" bind:this={logo}>Moonstone</h1>
			<p class="tagline">Swap three. Fill the moon.</p>
		</div>
		<div class="title-menu">
			{#each MODES as mode (mode)}
				<button type="button" class="big-card" onclick={() => onPlay(mode)}>
					<span class="big-face"><PieceArt stone={MODE_INFO[mode].stone} /></span>
					<span class="big-text">
						<b>{MODE_INFO[mode].name}</b>
						<span class="muted">{note(mode)}</span>
					</span>
					<Icon name="play" />
				</button>
			{/each}
			<button type="button" class="btn wide" onclick={onRules}><Icon name="book" size={20} /> How to play</button>
		</div>
	</div>
	<footer class="title-foot">
		<div class="foot-row">
			{#if import.meta.env.DEV}
				<button type="button" class="btn ghost" onclick={onLab}>Lab</button>
			{/if}
			{#if onInstall}
				<button type="button" class="btn ghost" onclick={onInstall}><Icon name="download" size={18} /> Install</button>
			{/if}
			<a class="btn ghost" href="../"><Icon name="home" size={18} /> Arcade</a>
		</div>
		<p class="arcade-version" bind:this={version} role="status"></p>
	</footer>
</main>
