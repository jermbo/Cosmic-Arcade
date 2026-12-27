<script lang="ts">
	import { specialIn } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import ItemRow from '../parts/ItemRow.svelte';
	import NeedTags from './NeedTags.svelte';
	import SkyTag from './SkyTag.svelte';

	/** A fish with all you need to catch it: where, when and in what weather. */
	let { fish }: { fish: Item } = $props();
	const special = $derived(specialIn(fish, store.season));
	const isOnlyNow = $derived(fish.seasons?.length === 1);
</script>

<ItemRow item={fish}>
	<span class="fish-row__facts">
		<span class="soft">Where</span><span>{fish.catch?.place ?? 'Not known'}</span>
		<span class="soft">When</span><span>{fish.catch?.time === 'Any' ? 'Any time' : fish.catch?.time}</span>
	</span>
	<span class="wrap tags">
		<SkyTag {fish} />
		{#if special}<span class="tag tag--special">{special}</span>{/if}
		{#if isOnlyNow}<span class="tag">Only in {store.season}</span>{/if}
		<NeedTags item={fish} />
	</span>
</ItemRow>

<style>
	.fish-row__facts {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.1rem 0.6rem;
		font-size: 0.875rem;
		line-height: 1.35;
	}
</style>
