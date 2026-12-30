<script lang="ts">
	import type { Gift } from '../../core/gifts.ts';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import { giftText } from './gift-text.ts';

	/** One gift with its picture and how you get it. */
	let { gift, isLiked = false }: { gift: Gift; isLiked?: boolean } = $props();
</script>

<span class="gift-line">
	<ItemPicture item={gift.item} size="1.75rem" />
	<span><strong>{gift.item.name}</strong>{#if isLiked}{' '}<span class="tag">Only liked, but easy</span>{/if}<br /><span class="soft small">{giftText(gift)}</span></span>
</span>

<style>
	.gift-line {
		display: grid;
		grid-template-columns: 1.75rem minmax(0, 1fr);
		align-items: center;
		gap: 0.6rem;
		line-height: 1.3;
	}
</style>
