<!-- One piece: its charm, and the light behind it when it is special. -->
<script lang="ts">
	import type { Charm, Special } from '../core/types.ts';

	let { charm, special = null }: { charm: Charm | null; special?: Special | null } = $props();
	const isComet = $derived(special === 'comet-row' || special === 'comet-column');
</script>

<svg class="piece-art" viewBox="0 0 100 100" aria-hidden="true">
	{#if isComet}
		<g transform={special === 'comet-column' ? 'rotate(90 50 50)' : ''}><use href="#light-tail" /></g>
	{:else if special === 'supernova'}
		<g class="pulse"><use href="#light-burst" /></g>
	{/if}
	{#if special === 'moonstone'}
		<use href="#charm-moonstone" />
	{:else if charm}
		<g class="tone-{charm}" transform={special ? 'translate(16 16) scale(0.68)' : ''}><use href="#charm-{charm}" width="100" height="100" /></g>
	{/if}
</svg>
