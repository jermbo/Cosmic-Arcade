<script lang="ts">
	// The page frame. `wide` pages spread their cards into columns when there is room.
	import type { Snippet } from 'svelte';
	import { app } from './app.svelte.ts';

	let { title, wide, footer, children }: { title: string; wide?: boolean; footer?: Snippet; children: Snippet } = $props();
</script>

<main class={wide ? 'page wide' : 'page'}>
	<header class="top">
		<button type="button" class="btn small" onclick={app.back}>← Back</button>
		<h1>{title}</h1>
	</header>
	<div class="body">{@render children()}</div>
	{#if footer}
		<footer class="foot">{@render footer()}</footer>
	{/if}
</main>
