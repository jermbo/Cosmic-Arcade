<script lang="ts" generics="Entry">
	import type { Snippet } from 'svelte';

	/** `isWide` puts the rows in two columns when there is room. Rows next to each other are as high as each other, so there are no holes. */
	let { entries, key, row, isWide = false }: { entries: Entry[]; key: (entry: Entry) => string; row: Snippet<[Entry]>; isWide?: boolean } = $props();
</script>

<!-- Rows in one panel, with a line between them. -->
<ul class={['row-list panel', isWide && 'row-list--wide']}>
	{#each entries as entry (key(entry))}<li class="row-list__row">{@render row(entry)}</li>{/each}
</ul>

<style>
	.row-list__row + .row-list__row {
		border-top: 2px solid var(--line);
	}

	@container page (width > 44rem) {
		.row-list--wide {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.row-list--wide > .row-list__row:nth-child(2) {
			border-top: 0;
		}

		.row-list--wide > .row-list__row:nth-child(even) {
			border-inline-start: 2px solid var(--line);
		}

		/* An empty place at the end, so the lines go on to the edge. */
		.row-list--wide:has(> .row-list__row:last-child:nth-child(odd):not(:first-child))::after {
			content: '';
			border-top: 2px solid var(--line);
			border-inline-start: 2px solid var(--line);
		}
	}
</style>
