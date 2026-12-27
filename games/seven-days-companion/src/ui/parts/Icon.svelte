<script lang="ts">
	import { ICONS } from './icons.ts';
	import type { IconName } from './icons.ts';

	const { name, size = 22 }: { name: IconName; size?: number } = $props();
</script>

<svg class="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
	<path d={ICONS[name]} />
</svg>

<style>
	.icon {
		flex: none;
	}
</style>
