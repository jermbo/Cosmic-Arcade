<script lang="ts">
	import { ICONS } from './bits.ts';

	/** Rounded line icons. */
	let { name, size = 22 }: { name: keyof typeof ICONS | string; size?: number } = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" class="icon">
	<path d={ICONS[name]} fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
</svg>
