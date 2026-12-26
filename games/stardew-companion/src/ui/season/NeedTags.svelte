<script lang="ts">
	import { isOpen, needsFor } from '../../core/farm.ts';
	import type { Item } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';

	/** The bundles of your farm that still need this item. */
	let { item }: { item: Item } = $props();
	const names = $derived(store.farm ? [...new Set(needsFor(store.farm, item.id).filter(isOpen).map((need) => need.bundle.name))] : []);
</script>

{#each names as name (name)}<span class="tag tag--need">{name}</span>{/each}
