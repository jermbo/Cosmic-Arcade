<!-- One layer of a scene, 1000 by 1000 units. It holds on to the top or the bottom of the screen, or it is stretched over all of it. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { at, children }: { at: 'top' | 'bottom' | 'all'; children: Snippet } = $props();
</script>

<svg class="layer at-{at}" viewBox="0 0 1000 1000" preserveAspectRatio={at === 'all' ? 'none' : 'xMidYMid meet'}>
	{@render children()}
</svg>
