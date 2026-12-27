<script lang="ts">
	import type { Snippet } from 'svelte';
	import { view } from '../../state/view.svelte.ts';

	type Props = { id: string; title: string; count?: number; isOpen?: boolean; isOnGround?: boolean; extra?: Snippet; children: Snippet };

	/** A section that opens and closes. It stays the way you left it: `isOpen` is only for the first time. `extra` goes next to the title. */
	let { id, title, count, isOpen = true, isOnGround = false, extra, children }: Props = $props();
</script>

<details class={['fold', !isOnGround && 'panel', isOnGround && 'fold--ground']} bind:open={() => view.folds[id] ?? isOpen, (open) => (view.folds[id] = open)}>
	<summary class="fold__summary">
		<h2>{title}</h2>
		{#if count !== undefined}<span class="tag">{count}</span>{/if}
		{@render extra?.()}
	</summary>
	{@render children()}
</details>
