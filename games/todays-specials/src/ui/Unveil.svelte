<script lang="ts">
	// A cloche rattles, flies off and leaves the dish in a puff of steam.
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="unveil">
	<div class="served">{@render children()}</div>
	<div class="unveil-over" aria-hidden="true">
		<span class="glow"></span><svg class="steam" viewBox="0 0 200 120">
			<path d="M62 112q-22-24 0-48t0-48" />
			<path d="M102 116q24-26 0-52t4-54" />
			<path d="M142 112q-20-22 0-44t-2-42" />
		</svg><span class="sparkles"><i></i><i></i><i></i><i></i></span><svg class="lid" viewBox="0 0 220 150">
			<circle cx="110" cy="22" r="14" />
			<path d="M14 132C16 70 58 36 110 36s94 34 96 96Z" />
			<path class="shine" d="M40 108c6-30 26-48 52-54" />
			<path d="M6 132h208v10H6Z" />
		</svg>
	</div>
</div>
