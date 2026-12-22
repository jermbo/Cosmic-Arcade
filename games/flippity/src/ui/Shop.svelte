<!-- The shop: themes, pebble styles and sound packs. Every item shows a live preview. -->
<script module lang="ts">
	import type { Kind } from '../app/shop.ts';
	import type { Side } from '../core/rules.ts';

	const TABS: { kind: Kind; name: string }[] = [
		{ kind: 'theme', name: 'Themes' },
		{ kind: 'stone', name: 'Pebbles' },
		{ kind: 'sound', name: 'Sounds' },
	];

	/** A tiny tray of 2 × 2 pebbles for the previews. */
	const PREVIEW: Side[] = [2, 1, 1, 2];
</script>

<script lang="ts">
	import { audio } from '../app/audio.ts';
	import type { Item, Looks } from '../app/shop.ts';
	import { CATALOG, LOOK_KEY } from '../app/shop.ts';
	import Icon from './Icon.svelte';
	import PipChip from './PipChip.svelte';
	import PipIcon from './PipIcon.svelte';
	import Stone from './Stone.svelte';

	interface ShopProps {
		pips: number;
		owned: string[];
		looks: Looks;
		onBuy: (item: Item) => boolean;
		onUse: (item: Item) => void;
		onBack: () => void;
	}

	let { pips, owned, looks, onBuy, onUse, onBack }: ShopProps = $props();
	let tab = $state<Kind>('theme');
	let short = $state<string | null>(null);
	const items = $derived(CATALOG.filter((i) => i.kind === tab));
</script>

{#snippet preview(item: Item)}
	{@const stone = item.kind === 'stone' ? item.id : looks.stone}
	<div class="pv" data-theme={item.kind === 'theme' ? item.id : undefined}>
		<div class={`pv-tray stones-${stone}`}>
			{#each PREVIEW as s, i (i)}<span class="pv-cell"><span class="dip"></span><span class="stone-wrap"><Stone side={s} /></span></span>{/each}
		</div>
	</div>
{/snippet}

<main class="menu page shop">
	<header class="bar">
		<button type="button" class="icon-btn" onclick={onBack} aria-label="Back">
			<Icon name="back" />
		</button>
		<div class="bar-title">
			<b>Shop</b>
		</div>
		<PipChip {pips} />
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
				}}>{t.name}</button
			>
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
					{#if item.kind === 'sound'}
						<button type="button" class="icon-btn small" aria-label={`Hear ${item.name}`} onclick={() => void audio.preview(item.id)}>
							<Icon name="speaker" size={18} />
						</button>
					{/if}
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
							aria-label={`Buy ${item.name} for ${item.price} pips`}><PipIcon size={16} /> {item.price}</button
						>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	<p class="muted center">Beat a bot to earn Pips. Big flips and corners pay too.</p>
</main>
