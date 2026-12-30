<script lang="ts">
	import { seedOf } from '../../core/crops.ts';
	import { fansOf } from '../../core/data.ts';
	import { isOpen, needsFor } from '../../core/farm.ts';
	import { hasSeasons, isRodFish } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import SkyTag from '../season/SkyTag.svelte';
	import SeasonTags from './SeasonTags.svelte';

	/** The short answer in a search result: who needs it, who loves it, where it is. */
	let { item }: { item: Item } = $props();

	const MAX_NAMES = 3;
	const needs = $derived(needsFor(store.farm, item.id));
	const open = $derived([...new Set(needs.filter(isOpen).map((need) => need.bundle.name))]);
	const fans = $derived(fansOf(item.id));
	/** The name of a seed finds its crop, so the answer always names the seed. */
	const source = $derived.by(() => {
		const seed = seedOf(item);
		if (!item.source) return 'Source unknown';
		return seed && seed !== item && !item.source.includes(seed.name) ? `${item.source}, or grow from ${seed.name}` : item.source;
	});
	const lovers = $derived(fans.loves.map((villager) => villager.name));
</script>

{#if open.length > 0}
	<span class="wrap answer__tags">{#each open as name (name)}<span class="tag tag--need">{name}</span>{/each}</span>
{:else if needs.length > 0}
	<span class="wrap"><span class="tag tag--done">Bundle done</span></span>
{/if}
{#if fans.universal === 'loves'}
	<span class="answer__fans">♥ Almost everyone</span>
{:else if lovers.length > 0}
	<span class="answer__fans"><span class="visually-hidden">Loved by</span><span aria-hidden="true">♥</span> {lovers.slice(0, MAX_NAMES).join(', ')}{lovers.length > MAX_NAMES ? ` +${lovers.length - MAX_NAMES}` : ''}</span>
{/if}
{#if isRodFish(item)}<span class="wrap tags">{#if hasSeasons(item)}<SeasonTags seasons={item.seasons} />{/if}<SkyTag fish={item} /></span>{/if}
<span class="answer__source">{source}</span>

<style>
	.answer__tags {
		gap: 0.3rem;
	}

	.answer__fans {
		color: var(--heart);
		font-size: 0.9rem;
		font-weight: 600;
	}

	.answer__source {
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
