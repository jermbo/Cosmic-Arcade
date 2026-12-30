<script lang="ts">
	import { fansOf } from '../../core/data.ts';
	import type { Item } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import VillagerChip from '../parts/VillagerChip.svelte';

	/** Who wants this item, and who loves a thing in `goods` that you make from it. */
	let { item, goods }: { item: Item; goods: Item[] } = $props();

	const fans = $derived(fansOf(item.id));
	const loved = $derived(goods.map((good) => ({ good, lovers: fansOf(good.id).loves })).filter(({ lovers }) => lovers.length > 0));
</script>

{#if fans.universal || fans.loves.length > 0 || fans.likes.length > 0 || loved.length > 0}
	<section class="panel panel--padded gifts">
		{#if fans.loves.length > 0}
			<h2><span class="gifts__heart" aria-hidden="true">♥</span> Loved by</h2>
			<div class="wrap">{#each fans.loves as villager (villager.id)}<VillagerChip {villager} />{/each}</div>
		{/if}
		{#each loved as { good, lovers } (good.id)}
			<h2><span class="gifts__heart" aria-hidden="true">♥</span> <a href={link('item', good.id)}>{good.name}</a> from it: loved by</h2>
			<div class="wrap">{#each lovers as villager (villager.id)}<VillagerChip {villager} />{/each}</div>
		{/each}
		{#if fans.universal}
			<h2>Almost everyone {fans.universal} it</h2>
			{#if fans.not.length > 0}
				<p class="soft">But not these villagers:</p>
				<div class="wrap">{#each fans.not as villager (villager.id)}<VillagerChip {villager} />{/each}</div>
			{/if}
		{/if}
		{#if fans.likes.length > 0}
			<h2>Liked by</h2>
			<div class="wrap">{#each fans.likes as villager (villager.id)}<VillagerChip {villager} />{/each}</div>
		{/if}
	</section>
{/if}

<style>
	.gifts {
		display: grid;
		gap: 0.6rem;
	}

	.gifts__heart {
		color: var(--heart);
	}
</style>
