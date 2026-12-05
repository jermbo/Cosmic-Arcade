<script lang="ts">
	// The front door's frame: the logo, the diner and the way out.
	import type { Snippet } from 'svelte';
	import Diner from './Diner.svelte';

	let {
		sign,
		tagline,
		top,
		installable,
		onInstall,
		children,
	}: { sign: string; tagline?: string; top?: Snippet; installable: boolean; onInstall: () => void; children: Snippet } = $props();
</script>

<div class="body">
	{@render top?.()}
	<div class="title-art">
		<h1 class="logo">Today's <span>Specials</span></h1>
		<Diner {sign} />
		{#if tagline}
			<p class="tagline">“{tagline}”</p>
		{/if}
	</div>
	<div class="stack">
		{@render children()}
		{#if installable}
			<button type="button" class="btn" onclick={onInstall}>Install the app</button>
		{/if}
		<a class="link" href="../">Back to the game page</a>
	</div>
</div>
