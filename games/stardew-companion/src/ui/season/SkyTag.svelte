<script lang="ts">
	import { skyFor } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import PixelIcon from '../parts/PixelIcon.svelte';

	/** The weather that a fish needs. Nothing when any weather is fine. */
	let { fish }: { fish: Item } = $props();
	const sky = $derived(skyFor(fish));
</script>

{#if sky === 'rain'}
	<span class="tag tag--rain"><PixelIcon name="rain" size={14} />Needs rain</span>
{:else if sky === 'sun'}
	<span class="tag"><PixelIcon name="sun" size={14} />Needs sun</span>
{:else if sky === 'unknown'}
	<span class="tag">Weather not known</span>
{/if}
