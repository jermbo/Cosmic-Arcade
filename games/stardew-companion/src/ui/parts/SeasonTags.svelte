<script lang="ts">
	import { SEASONS } from '../../core/types.ts';
	import type { Season } from '../../core/types.ts';
	import PixelIcon from './PixelIcon.svelte';

	let { seasons }: { seasons: Season[] | null } = $props();
	const isAny = $derived(!seasons || seasons.length === SEASONS.length);
</script>

<span class="season-tags">
	{#if isAny}
		<span class="tag">Any season</span>
	{:else}
		{#each seasons ?? [] as season (season)}
			<span class="tag season-tags__season"><PixelIcon name={season} size={14} />{season}</span>
		{/each}
	{/if}
</span>

<style>
	.season-tags {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}

	.season-tags__season {
		text-transform: capitalize;
	}
</style>
