<!-- The shop: themes and paint sets. Every item shows a live preview. -->
<script lang="ts">
	import { audio } from '../app/audio.ts';
	import type { Item, Kind, Looks } from '../app/shop.ts';
	import { CATALOG, LOOK_KEY, paintOf } from '../app/shop.ts';
	import Boat from './Boat.svelte';
	import CoinChip from './CoinChip.svelte';
	import CoinIcon from './CoinIcon.svelte';
	import Icon from './Icon.svelte';

	const TABS: { kind: Kind; name: string }[] = [
		{ kind: 'theme', name: 'Themes' },
		{ kind: 'paint', name: 'Paint' },
	];

	interface ShopProps {
		coins: number;
		owned: string[];
		looks: Looks;
		onBuy: (item: Item) => boolean;
		onUse: (item: Item) => void;
		onBack: () => void;
	}

	let { coins, owned, looks, onBuy, onUse, onBack }: ShopProps = $props();

	let tab = $state<Kind>('theme');
	let short = $state<string | null>(null);
	const items = $derived(CATALOG.filter((i) => i.kind === tab));
</script>

{#snippet preview(item: Item)}
	{@const paint = paintOf(item.kind === 'paint' ? item.id : looks.paint)}
	<div class="pv" data-theme={item.kind === 'theme' ? item.id : undefined}>
		<div class="pv-sea">
			<span class="pv-boat b1"><Boat id="tug" dir="h" {paint} /></span>
			<span class="pv-boat b2"><Boat id="dinghy" dir="h" {paint} /></span>
			<span class="pv-boat b3"><Boat id="sailboat" dir="h" {paint} /></span>
		</div>
	</div>
{/snippet}

<main class="menu page shop">
	<header class="bar">
		<button type="button" class="icon-btn" onclick={onBack} aria-label="Back"><Icon name="back" /></button>
		<div class="bar-title"><b>Shop</b></div>
		<CoinChip {coins} />
	</header>
	<div class="tabs" role="tablist">
		{#each TABS as t (t.kind)}
			<button
				type="button"
				role="tab"
				aria-selected={tab === t.kind}
				class={tab === t.kind ? 'on' : ''}
				onclick={() => {
					tab = t.kind;
					audio.play('ui');
				}}
			>{t.name}</button>
		{/each}
	</div>
	<ul class="shop-grid">
		{#each items as item (item.id)}
			{@const has = owned.includes(item.id)}
			{@const using = looks[LOOK_KEY[item.kind]] === item.id}
			<li class={`shop-item${using ? ' using' : ''}`}>
				{@render preview(item)}
				<div class="shop-text">
					<b>{item.name}{#if item.tone}<span class="tone">{item.tone}</span>{/if}</b>
					<span>{item.blurb}</span>
				</div>
				<div class="shop-actions">
					{#if using}
						<span class="in-use"><Icon name="check" size={16} /> In use</span>
					{:else if has}
						<button type="button" class="btn small" onclick={() => onUse(item)}>Use</button>
					{:else}
						<button
							type="button"
							class={`btn small primary${short === item.id ? ' shake' : ''}`}
							onclick={() => {
								if (!onBuy(item)) {
									short = item.id;
									window.setTimeout(() => (short = null), 500);
								}
							}}
							aria-label={`Buy ${item.name} for ${item.price} coins`}
						><CoinIcon size={16} /> {item.price}</button>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	<p class="muted center">Sink boats and win to earn Coins. Hard pays the most.</p>
</main>
