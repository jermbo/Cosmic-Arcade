<script lang="ts">
	// Tally marks in fives. The first `used` marks are rubbed out.
	let { total, used }: { total: number; used: number } = $props();
	const groups = $derived(Array.from({ length: Math.ceil(total / 5) }, (_, g) => Math.min(5, total - g * 5)));
</script>

<div class="tally" role="img" aria-label="{total - used} of {total} flips left">
	{#each groups as count, g (g)}
		<svg viewBox="0 0 60 44">
			{#each Array.from({ length: count }, (_, i) => i) as i (i)}
				<path class={g * 5 + i < used ? 'used' : ''} d={i < 4 ? `M${10 + i * 12} 6q${i % 2 ? 3 : -2} 16 ${i % 2 ? -1 : 1} 32` : 'M3 32Q28 24 55 10'} />
			{/each}
		</svg>
	{/each}
</div>
