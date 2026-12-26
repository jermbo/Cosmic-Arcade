<script lang="ts" generics="Entry">
	import type { Snippet } from 'svelte';

	let { entries, key, row }: { entries: Entry[]; key: (entry: Entry) => string; row: Snippet<[Entry]> } = $props();
</script>

<!-- Rows in one panel, with a line between them. -->
<ul class="row-list panel">
	{#each entries as entry (key(entry))}<li class="row-list__row" data-glide={key(entry)}>{@render row(entry)}</li>{/each}
</ul>

<style>
	.row-list__row + .row-list__row {
		border-top: 2px solid var(--line);
	}
</style>
