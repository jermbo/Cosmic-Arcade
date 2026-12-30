<script lang="ts">
	import { itemById } from '../../core/data.ts';
	import type { ItemCount } from '../../core/types.ts';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import { goldText } from '../season/plan-text.ts';

	/** What a thing takes, each with a small picture: 30 Wood, 1 Copper Bar. `note` is for a recipe that takes any of a group. */
	let { price, materials = [], note }: { price?: number; materials?: ItemCount[]; note?: string } = $props();
</script>

<span class="materials">
	{#if price}<span class="materials__one"><PixelIcon name="coin" size={18} />{goldText(price)}</span>{/if}
	{#each materials as { item, count } (item)}
		<span class="materials__one"><ItemPicture item={itemById.get(item)!} size="1.25rem" />{count.toLocaleString('en')} {itemById.get(item)!.name}</span>
	{/each}
	{#if note}<span>{note}</span>{/if}
</span>

<style>
	.materials {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.75rem;
		font-size: 0.9375rem;
		line-height: 1.4;
	}

	.materials__one {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
	}
</style>
