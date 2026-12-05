<script lang="ts">
	// One small page of the pocket guide.
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import type { IconName } from './parts.ts';

	let { at, title, icon, children }: { at: number; title?: string; icon?: IconName; children: Snippet } = $props();
</script>

<div class="mini mini-{at}">
	{#if title}
		<h3>{#if icon}<Icon name={icon} />{/if}{title}</h3>
	{/if}
	{@render children()}
</div>
