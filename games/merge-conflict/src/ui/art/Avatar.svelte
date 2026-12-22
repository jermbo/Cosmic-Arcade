<script lang="ts">
	import { CAST, type CastId } from '#catalog';
	import Head from './Head.svelte';

	let { id, size = 40 }: { id: CastId; size?: number } = $props();

	const person = $derived(CAST[id]);
</script>

<svg class="avatar" width={size} height={size} viewBox="-21 -26 42 42" role="img" aria-label={person.name}>
	<rect x="-21" y="-26" width="42" height="42" fill="var(--art-wall-2)" />
	{#if id === 'kettle'}
		<path d="M-11 -9H9L12 10H-14ZM9 -5C19 -6 18 5 10 4M-11 -7-17 -12-13 -1ZM-5 -9V-13H3V-9" fill="var(--art-pop)" stroke="var(--art-line)" stroke-width="1.8" stroke-linejoin="round" />
		<path d="M-5 -1V1M3 -1V1M-5 5Q-1 8 3 5" fill="none" stroke="var(--art-line)" stroke-width="1.8" stroke-linecap="round" />
	{:else}
		<path d="M-16 17C-15 5 -9 9 0 9S15 5 16 17Z" fill={`var(--shirt-${person.shirt})`} stroke="var(--art-line)" stroke-width="1.5" />
		<g transform="translate(0 -2)"><Head {person} /></g>
	{/if}
</svg>

<style>
	.avatar {
		flex: none;
		border: 2px solid var(--art-line);
		border-radius: var(--radius-small);
	}
</style>
