<script lang="ts">
	// The front door's frame: the logo, the diner and the way out.
	import { bindVersionDoor } from '@arcade/app-life';
	import type { Snippet } from 'svelte';
	import { APP_VERSION } from '../app/version.ts';
	import Diner from './Diner.svelte';

	let {
		sign,
		tagline,
		top,
		installable,
		onInstall,
		children,
	}: { sign: string; tagline?: string; top?: Snippet; installable: boolean; onInstall: () => void; children: Snippet } = $props();
	let versionEl = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!versionEl) return;
		return bindVersionDoor(versionEl, APP_VERSION);
	});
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
		<footer class="title-foot">
			<a class="link" href="../">Back to the game page</a>
			<p class="arcade-version" bind:this={versionEl} role="status"></p>
		</footer>
	</div>
</div>
