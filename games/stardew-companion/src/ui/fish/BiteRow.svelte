<script lang="ts">
	import { hoursText, isQuestFish } from '../../core/fish.ts';
	import type { Water } from '../../core/fish.ts';
	import { specialIn } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import ItemRow from '../parts/ItemRow.svelte';
	import NeedTags from '../season/NeedTags.svelte';
	import { goldText } from '../season/plan-text.ts';
	import SkyTag from '../season/SkyTag.svelte';

	/** A fish with its hours and its price. Under a place that says it all, the row does not say the place again. */
	let { fish, water, words }: { fish: Item; water?: Water; words?: string } = $props();
	const PLAIN = { ocean: 'Ocean', river: 'River', lake: 'Mountain Lake' } as Record<string, string>;
	const place = $derived(water && fish.catch?.place === PLAIN[water] ? null : fish.catch?.place);
	const hours = $derived(hoursText(fish));
	const special = $derived(specialIn(fish, store.season));
</script>

<ItemRow item={fish} {words}>
	<span class="bite">
		<span class="small">{hours === 'Any' ? 'Any time' : hours}{#if place}{' '}<span class="soft">• {place}</span>{/if}</span>
		{#if fish.sellPrice}<strong class="bite__price">{goldText(fish.sellPrice)}</strong>{/if}
	</span>
	<span class="wrap tags">
		<SkyTag {fish} />
		{#if special}<span class="tag tag--special">{special}</span>{/if}
		{#if isQuestFish(fish)}<span class="tag tag--special">Only in a quest of Mr. Qi</span>{/if}
		{#if fish.seasons?.length === 1}<span class="tag">Only in {store.season}</span>{/if}
		<NeedTags item={fish} />
	</span>
</ItemRow>

<style>
	.bite {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		line-height: 1.35;
	}

	.bite__price {
		color: var(--green);
		font-variant-numeric: tabular-nums;
	}

	/* The price stands at the end of the row. */
	:global(.picture-row__text):has(.bite) {
		flex: 1;
	}
</style>
