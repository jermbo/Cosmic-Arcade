<!-- A little gold coin with a tile on it. -->
<script lang="ts">
	let { size = 18 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" class="coin-icon">
	<circle cx="12" cy="12" r="8.6" class="coin-body" />
	<rect x="8.6" y="8.6" width="6.8" height="6.8" rx="1.8" class="coin-mark" />
</svg>
