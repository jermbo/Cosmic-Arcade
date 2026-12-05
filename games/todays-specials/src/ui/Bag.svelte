<script lang="ts">
	// What the crew has gathered so far.
	let { found }: { found: string[] } = $props();
</script>

{#if !found.length}
	<p class="hint">Your bag is empty so far.</p>
{:else}
	<ul class="bag" aria-label="In your bag">
		{#each found as name, i (i)}
			<li>{name || `Ingredient ${i + 1}`}</li>
		{/each}
	</ul>
{/if}
