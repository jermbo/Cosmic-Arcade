<!-- A little gold coin with an anchor. -->
<script lang="ts">
	let { size = 18 }: { size?: number } = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" class="coin-icon">
	<circle cx="12" cy="12" r="8.6" class="coin-body" />
	<path d="M 12 8 L 12 16 M 10 10 L 14 10 M 8.6 13.4 C 9 15.2 10.4 16.2 12 16.2 C 13.6 16.2 15 15.2 15.4 13.4" class="coin-mark" />
</svg>
