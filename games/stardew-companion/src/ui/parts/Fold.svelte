<script lang="ts">
	import type { Snippet } from 'svelte';
	import { view } from '../../state/view.svelte.ts';

	type Props = { id: string; title: string; count?: number; isOpen?: boolean; isOnGround?: boolean; isFound?: boolean; extra?: Snippet; children: Snippet };

	/** A section that opens and closes. It stays the way you left it: `isOpen` is only for the first time. `isFound` keeps it open while a search has something in it. `extra` goes next to the title. */
	let { id, title, count, isOpen = true, isOnGround = false, isFound = false, extra, children }: Props = $props();
</script>

<details class={['fold', !isOnGround && 'panel', isOnGround && 'fold--ground']} bind:open={() => isFound || (view.folds[id] ?? isOpen), (open) => isFound || (view.folds[id] = open)}>
	<summary class="fold__summary">
		<h2>{title}</h2>
		{#if count !== undefined}<span class="tag">{count}</span>{/if}
		{@render extra?.()}
	</summary>
	{@render children()}
</details>
