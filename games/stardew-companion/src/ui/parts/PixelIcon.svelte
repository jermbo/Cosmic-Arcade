<script lang="ts">
	import { iconShapes } from '../../art/icons.ts';
	import type { IconName } from '../../art/icons.ts';

	let { name, size = 24 }: { name: IconName; size?: number } = $props();
</script>

<!-- Always a picture next to a word, so a screen reader can skip it. -->
<svg class="pixel-icon" width={size} height={size} viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
	{#each iconShapes(name) as { color, path } (color)}<path d={path} fill={color} />{/each}
</svg>

<style>
	.pixel-icon {
		flex: none;
		display: block;
	}
</style>
