<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Item } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import ItemPicture from './ItemPicture.svelte';
	import Matched from './Matched.svelte';

	/** `children` go under the name, and `detail` below them. With none of the two, the row shows where to get the item. `words` are marked in the name. */
	let { item, words, detail, children }: { item: Item; words?: string; detail?: string; children?: Snippet } = $props();
</script>

<a class="item-row" href={link('item', item.id)}>
	<span class="item-row__slot" data-part="picture"><ItemPicture {item} /></span>
	<span class="item-row__text">
		<span class="item-row__name" data-part="name"><Matched name={item.name} {words} /></span>
		{@render children?.()}
		{#if detail || !children}<span class="item-row__source">{detail || (item.source ?? 'Source unknown')}</span>{/if}
	</span>
</a>

<style>
	.item-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.5rem;
		padding: 0.5rem 0.75rem;
		color: inherit;
		text-decoration: none;
	}

	.item-row__slot {
		flex: none;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		background: var(--slot);
		box-shadow: inset 0 0 0 2px var(--line);
	}

	.item-row__text {
		display: grid;
		gap: 0.15rem;
		min-width: 0;
	}

	.item-row__name {
		justify-self: start;
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.item-row__source {
		display: -webkit-box;
		overflow: hidden;
		color: var(--ink-soft);
		font-size: 0.875rem;
		line-height: 1.35;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}
</style>
