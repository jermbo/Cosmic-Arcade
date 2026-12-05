<script lang="ts">
	// The finished dish. With `unveil`, a cloche lifts off it first.
	import { untrack } from 'svelte';
	import type { Session } from '../core/session.ts';
	import DrawingView from './DrawingView.svelte';
	import { useDrawing } from './drawing.svelte.ts';
	import Unveil from './Unveil.svelte';

	let { s, unveil }: { s: Session; unveil?: boolean } = $props();
	const drawing = useDrawing(() => s.id);
	// Only on arrival, and not when the crew comes back to a reaction they have already seen.
	const covered = untrack(() => !!unveil && !s.reaction);
</script>

{#snippet dish()}
	{#if s.canvas === 'paper'}
		<p class="paper-note">Hold up the sketchbook.</p>
	{:else if drawing.strokes}
		<DrawingView strokes={drawing.strokes} />
	{/if}
{/snippet}

<div class="dish-art">
	{#if covered}
		<Unveil>{@render dish()}</Unveil>
	{:else}
		{@render dish()}
	{/if}
</div>
