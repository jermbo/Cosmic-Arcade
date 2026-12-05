<script lang="ts">
	// The button that moves on. It often appears right under the finger that just flipped a card.
	import type { Snippet } from 'svelte';
	import { settledSince } from './cards.svelte.ts';

	let { onClick, className = 'btn primary big', children }: { onClick: () => void; className?: string; children: Snippet } = $props();
	const settled = settledSince();
</script>

<button type="button" class={className} onclick={() => settled() && onClick()}>{@render children()}</button>
