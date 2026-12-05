<script lang="ts">
	import type { Dish } from '../core/book.ts';
	import PosterSheet from './PosterSheet.svelte';

	let { dish }: { dish: Dish } = $props();
	let open = $state(false);
</script>

<button type="button" class="btn" onclick={() => (open = true)}>Make a poster</button>
{#if open}
	<PosterSheet {dish} onClose={() => (open = false)} />
{/if}
