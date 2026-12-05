<script lang="ts">
	import type { SaveData } from '../app/save.ts';
	import { BOT_NAME } from '../app/save.ts';
	import { count } from '../core/rules.ts';
	import BotFace from './BotFace.svelte';
	import Hero from './Hero.svelte';
	import Icon from './Icon.svelte';
	import Logo from './Logo.svelte';
	import PairFace from './PairFace.svelte';
	import PipChip from './PipChip.svelte';
	import Stone from './Stone.svelte';

	interface TitleProps {
		data: SaveData;
		calm: boolean;
		onContinue: () => void;
		onNew: () => void;
		onRules: () => void;
		onShop: () => void;
		onSettings: () => void;
		onInstall?: () => void;
	}

	let props: TitleProps = $props();
	const g = $derived(props.data.game);
	const c = $derived(g ? count(g.cells) : null);
</script>

<main class="menu title">
	<div class="top-row">
		<PipChip pips={props.data.pips} />
		<button type="button" class="icon-btn" onclick={props.onSettings} aria-label="Settings">
			<Icon name="gear" />
		</button>
	</div>
	<div class="hero">
		<Logo calm={props.calm} />
		<p class="tagline">Trap a line. Flip it over.</p>
		<Hero calm={props.calm} />
	</div>

	{#if g && c}
		<button type="button" class="big-card continue" onclick={props.onContinue}>
			<span class="big-face">{#if g.opponent === 'pair'}<PairFace size={52} />{:else}<BotFace bot={g.opponent} size={56} />{/if}</span>
			<span class="big-text">
				<span class="eyebrow">Continue</span>
				<b>{g.opponent === 'pair' ? 'Pass and play' : `Vs ${BOT_NAME[g.opponent]}`}</b>
				<span class="muted">{g.n}×{g.n} · Dark {c.dark} – Light {c.light}</span>
			</span>
			<Icon name="play" />
		</button>
	{/if}

	<button type="button" class={`big-card new${g ? ' quiet' : ''}`} onclick={props.onNew}>
		<span class="big-face"><Stone side={1} className="big stones-river" /></span>
		<span class="big-text">
			<b>New game</b>
			<span class="muted">Three bots, or a friend on this phone</span>
		</span>
		<Icon name="play" />
	</button>

	<nav class="menu-grid">
		<button type="button" class="tile-btn" onclick={props.onShop}>
			<Icon name="shop" />
			<b>Shop</b>
			<span>Looks and sounds</span>
		</button>
		<button type="button" class="tile-btn" onclick={props.onRules}>
			<Icon name="book" />
			<b>How to play</b>
			<span>Rules and Pips</span>
		</button>
	</nav>

	<div class="foot-row">
		{#if props.onInstall}
			<button type="button" class="btn ghost" onclick={props.onInstall}><Icon name="download" size={18} /> Install</button>
		{/if}
		<a class="btn ghost" href="../"><Icon name="home" size={18} /> Arcade</a>
	</div>
</main>
