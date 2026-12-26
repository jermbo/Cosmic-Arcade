<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Item } from '../../core/types.ts';
	import ItemRow from '../parts/ItemRow.svelte';

	/** What is there in every season. It is closed, because it is not why you came. */
	let { items, row }: { items: Item[]; row?: Snippet<[Item]> } = $props();
</script>

{#if items.length > 0}
	<details class="panel all-year">
		<summary class="all-year__summary"><h2>All year ({items.length})</h2></summary>
		{#each items as item (item.id)}{#if row}{@render row(item)}{:else}<ItemRow {item} />{/if}{/each}
	</details>
{/if}

<style>
	.all-year__summary {
		display: flex;
		align-items: center;
		min-height: 3.25rem;
		padding: 0.5rem 1rem;
		cursor: pointer;
	}

	.all-year__summary::before {
		content: '▸';
		margin-inline-end: 0.6rem;
	}

	.all-year[open] .all-year__summary::before {
		content: '▾';
	}

	.all-year__summary::-webkit-details-marker {
		display: none;
	}
</style>
