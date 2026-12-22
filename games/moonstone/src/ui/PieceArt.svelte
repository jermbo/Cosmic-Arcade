<!-- One piece: its stone, and the light behind it when it is special. -->
<script lang="ts">
	import type { Stone, Special } from '../core/types.ts';

	let { stone, special = null }: { stone: Stone | null; special?: Special | null } = $props();
	const isComet = $derived(special === 'comet-row' || special === 'comet-column');
</script>

<svg class="piece-art" viewBox="0 0 100 100" aria-hidden="true">
	{#if isComet}
		<g transform={special === 'comet-column' ? 'rotate(90 50 50)' : ''}><use href="#light-comet" /></g>
	{:else if special === 'supernova'}
		<g class="pulse"><use href="#light-supernova" /></g>
	{/if}
	{#if special === 'moonstone'}
		<use href="#stone-moonstone" />
	{:else if stone}
		<g class="of-{stone}" transform={special ? 'translate(15 15) scale(0.7)' : ''}><use href="#stone-{stone}" width="100" height="100" /></g>
	{/if}
</svg>
