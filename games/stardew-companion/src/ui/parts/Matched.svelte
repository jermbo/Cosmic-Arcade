<script lang="ts">
	/** A name, with the letters that you typed marked in it. */
	let { name, words = '' }: { name: string; words?: string } = $props();
	const start = $derived(words.trim() ? name.toLowerCase().indexOf(words.trim().toLowerCase()) : -1);
	const end = $derived(start + words.trim().length);
</script>

{#if start < 0}{name}{:else}{name.slice(0, start)}<mark class="matched">{name.slice(start, end)}</mark>{name.slice(end)}{/if}

<style>
	.matched {
		background: linear-gradient(var(--gold), var(--gold)) 0 100% / 100% 0.32em no-repeat;
		color: inherit;
	}
</style>
