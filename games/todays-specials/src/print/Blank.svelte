<script lang="ts">
	// Lines to write on.
	let { label, tall }: { label: string; tall?: boolean } = $props();
</script>

<p class="blank{tall ? ' tall' : ''}"><span>{label}</span></p>
