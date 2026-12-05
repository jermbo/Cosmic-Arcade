<!-- The shop: themes, tile styles and sound packs, bought with coins from mended windows. -->
<script lang="ts">
	import { audio } from '../app/audio.ts';
	import type { Item, Kind, Looks } from '../app/shop.ts';
	import { CATALOG, EARN } from '../app/shop.ts';
	import Back from './Back.svelte';
	import CoinChip from './CoinChip.svelte';
	import Icon from './Icon.svelte';

	const TABS: { kind: Kind; name: string }[] = [
		{ kind: 'theme', name: 'Themes' },
		{ kind: 'tiles', name: 'Tiles' },
		{ kind: 'sound', name: 'Sounds' },
	];

	const LOOK_KEY: Record<Kind, keyof Looks> = { theme: 'theme', tiles: 'tiles', sound: 'sound' };

	interface Props {
		coins: number;
		owned: string[];
		looks: Looks;
		onBuy: (item: Item) => boolean;
		onUse: (item: Item) => void;
		onBack: () => void;
	}

	let { coins, owned, looks, onBuy, onUse, onBack }: Props = $props();

	let tab = $state<Kind>('theme');
	let shake = $state('');
	let justBought = $state('');

	/** A small board drawn in the item's theme and tile style, so you see before you buy. */
	const PREVIEW_CELLS: [number, number][] = [
		[0, 0],
		[1, 1],
		[2, 2],
		[2, 3],
		[3, 2],
		[-1, 0],
	];
</script>

{#snippet preview(item: Item)}<span class="preview" data-theme={item.kind === 'theme' ? item.id : looks.theme} data-tiles={item.kind === 'tiles' ? item.id : looks.tiles} aria-hidden="true">{#each PREVIEW_CELLS as [n, c], i}<span class="tile k{c}"><span class="face"><span class="glass"></span>{#if n >= 0}<span class="num{i === 0 ? ' given' : ''}">{n + 1}</span>{/if}</span></span>{/each}</span>{/snippet}

<main class="screen shop" data-layer>
	<Back {onBack} title="Shop"><CoinChip {coins} /></Back>
	<p class="muted lead">Earn coins by mending windows: {EARN.level.easy}–{EARN.level.expert} per window, more with no hints, a new best or a daily streak.</p>
	<div class="tabs" role="tablist">{#each TABS as t (t.kind)}<button role="tab" aria-selected={tab === t.kind} class={tab === t.kind ? 'on' : ''} onclick={() => (tab = t.kind)}>{t.name}</button>{/each}</div>
	<div class="shop-grid" role="tabpanel">
		{#each CATALOG.filter((i) => i.kind === tab) as item, k (item.id)}
			{@const have = owned.includes(item.id)}
			{@const using = looks[LOOK_KEY[item.kind]] === item.id}
			<article class="puff shop-item{using ? ' using' : ''}{shake === item.id ? ' shake' : ''}{justBought === item.id ? ' bought' : ''}" style:--i={String(k)}
				>{#if item.kind === 'sound'}<button class="sound-preview" onclick={() => void audio.preview(item.id)} aria-label="Play a sample of {item.name}"><Icon name="speaker" size={28} /><span>Listen</span></button>{:else}{@render preview(item)}{/if}<div class="shop-text"><b>{item.name}{#if item.tone}<span class="tone">{item.tone}</span>{/if}</b><small>{item.blurb}</small></div>{#if using}<span class="shop-state"><Icon name="check" size={16} /> In use</span>{:else if have}<button class="btn btn-small" onclick={() => onUse(item)}>Use</button>{:else}<button
						class="btn btn-small btn-main"
						onclick={() => {
							if (onBuy(item)) {
								justBought = item.id;
								window.setTimeout(() => (justBought = ''), 700);
							} else {
								shake = item.id;
								window.setTimeout(() => (shake = ''), 400);
							}
						}}
						aria-label="Buy {item.name} for {item.price} coins"><Icon name="coin" size={16} /> {item.price}</button
					>{/if}</article
			>
		{/each}
	</div>
</main>
