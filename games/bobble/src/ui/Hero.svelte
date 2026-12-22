<!-- The hero: a strip of harbor where the Tug bobs along. Tap it for a splash. -->
<script lang="ts">
	import { audio } from '../app/audio.ts';
	import type { Paint } from '../app/shop.ts';
	import Boat from './Boat.svelte';

	let { paint, calm }: { paint: Paint; calm: boolean } = $props();

	let splash = $state(0);
</script>

<div class="hero-sea" aria-hidden="true">
	<span class="wave w1"></span>
	<span class="wave w2"></span>
	<button
		type="button"
		tabindex={-1}
		class="hero-boat"
		onclick={() => {
			splash += 1;
			audio.play('splash');
		}}
	><Boat id="tug" dir="h" {paint} /></button>
	<span class="hero-dinghy"><Boat id="dinghy" dir="h" {paint} /></span>
	<span class="hero-lantern"><span class="lantern"><span class="glow"></span><span class="flame"></span></span></span>
	{#if splash > 0 && !calm}
		{#key splash}
			<span class="hero-ring"></span>
		{/key}
	{/if}
</div>
