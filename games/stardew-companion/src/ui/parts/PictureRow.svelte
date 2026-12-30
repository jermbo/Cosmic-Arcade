<script lang="ts">
	import type { Snippet } from 'svelte';
	import Matched from './Matched.svelte';

	/** A row that opens a page: a picture, a name, and then `children` and `detail`. `words` are marked in the name. */
	let { href, name, words, detail, picture, children }: { href: string; name: string; words?: string; detail?: string; picture: Snippet; children?: Snippet } = $props();
</script>

<a class="picture-row" {href}>
	<span class="picture-row__slot" data-part="picture">{@render picture()}</span>
	<span class="picture-row__text">
		<span class="picture-row__name" data-part="name"><Matched {name} {words} /></span>
		{@render children?.()}
		{#if detail}<span class="picture-row__detail">{detail}</span>{/if}
	</span>
</a>

<style>
	.picture-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.5rem;
		padding: 0.5rem 0.75rem;
		color: inherit;
		text-decoration: none;
	}

	.picture-row__slot {
		flex: none;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		background: var(--slot);
		box-shadow: inset 0 0 0 2px var(--line);
	}

	.picture-row__text {
		display: grid;
		gap: 0.15rem;
		min-width: 0;
	}

	.picture-row__name {
		justify-self: start;
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.picture-row__detail {
		display: -webkit-box;
		overflow: hidden;
		color: var(--ink-soft);
		font-size: 0.875rem;
		line-height: 1.35;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}
</style>
