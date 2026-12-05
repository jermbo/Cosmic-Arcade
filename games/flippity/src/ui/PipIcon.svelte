<!-- A tiny pebble: the Pip. -->
<script lang="ts">
	let { size = 18 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" class="pip-icon">
	<path d="M 12 4.5 C 17.2 4.5 20.5 8.2 20.5 12.8 C 20.5 17 17 19.8 12 19.8 C 7 19.8 3.5 17 3.5 12.8 C 3.5 8.2 6.8 4.5 12 4.5 Z" class="pip-body" />
	<path d="M 8.2 9.6 C 9.2 8.4 10.6 7.9 12 8" class="pip-shine" />
</svg>
