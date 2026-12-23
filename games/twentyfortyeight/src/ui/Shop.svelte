<!-- The shop: themes and tile colors. Every item shows a live preview. -->
<script lang="ts">
	import { audio } from '../app/audio.ts';
	import type { Item, Kind, Looks } from '../app/shop.ts';
	import { CATALOG } from '../app/shop.ts';
	import { tileSetById } from '../app/tiles.ts';
	import CoinChip from './CoinChip.svelte';
	import CoinIcon from './CoinIcon.svelte';
	import Icon from './Icon.svelte';
	import MiniTile from './MiniTile.svelte';
	import Screen from './Screen.svelte';

	const TABS: { kind: Kind; name: string }[] = [
		{ kind: 'theme', name: 'Themes' },
		{ kind: 'tiles', name: 'Tiles' },
	];
	const SHAKE_MS = 500;

	interface ShopProps {
		coins: number;
		owned: string[];
		looks: Looks;
		/** Gives false when the player can't pay. */
		onBuy: (item: Item) => boolean;
		onUse: (item: Item) => void;
		onBack: () => void;
	}

	let { coins, owned, looks, onBuy, onUse, onBack }: ShopProps = $props();

	let tab = $state<Kind>('theme');
	/** The item whose button shakes, because there are not enough Coins. */
	let short = $state<string | null>(null);
	const items = $derived(CATALOG.filter((i) => i.kind === tab));

	function tryToBuy(item: Item) {
		if (onBuy(item)) return;
		short = item.id;
		window.setTimeout(() => (short = null), SHAKE_MS);
	}
</script>

{#snippet wallet()}<CoinChip {coins} />{/snippet}

<Screen title="Shop" {onBack} right={wallet}>
	<div class="tabs" role="tablist">
		{#each TABS as t (t.kind)}
			<button
				type="button"
				role="tab"
				aria-selected={tab === t.kind}
				onclick={() => {
					tab = t.kind;
					audio.play('ui');
				}}
			>{t.name}</button>
		{/each}
	</div>
	<ul class="shop-grid">
		{#each items as item (item.id)}
			{const using = $derived(looks[item.kind] === item.id)}
			{const set = $derived(tileSetById(item.kind === 'tiles' ? item.id : looks.tiles))}
			<li class={`shop-item${using ? ' using' : ''}`}>
				<div class="pv" data-theme={item.kind === 'theme' ? item.id : undefined}>
					<div class={`pv-board${item.kind === 'tiles' ? ' all' : ''}`}>
						{#each item.kind === 'tiles' ? [2, 8, 32, 64, 128, 256, 512, 1024, 2048] : [2, 8, 32, 256] as value (value)}<MiniTile {value} {set} />{/each}
					</div>
				</div>
				<div class="shop-text">
					<b>{item.name}{#if item.tone}<span class="tone">{item.tone}</span>{/if}</b>
					<span>{item.blurb}</span>
				</div>
				<div class="shop-actions">
					{#if using}
						<span class="in-use"><Icon name="check" size={16} /> In use</span>
					{:else if owned.includes(item.id)}
						<button type="button" class="btn small" onclick={() => onUse(item)}>Use</button>
					{:else}
						<button type="button" class={`btn small primary${short === item.id ? ' shake' : ''}`} onclick={() => tryToBuy(item)} aria-label={`Buy ${item.name} for ${item.price} Coins`}>
							<CoinIcon size={16} /> {item.price}
						</button>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	<p class="muted center">Bigger tiles pay more Coins when a game ends.</p>
</Screen>
