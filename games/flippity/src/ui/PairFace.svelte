<!-- Two pebbles side by side: pass and play. -->
<script lang="ts">
	import Stone from './Stone.svelte';

	let { size = 44 }: { size?: number } = $props();
</script>

<span class="pair-face" style:width={`${size}px`} style:height={`${size}px`} aria-hidden="true">
	<Stone side={1} />
	<Stone side={2} />
</span>
