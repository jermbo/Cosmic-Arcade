<script lang="ts">
	import type { Dish } from '../core/book.ts';
	import DrawingView from './DrawingView.svelte';
	import { useDrawing } from './drawing.svelte.ts';

	let { dish }: { dish: Dish } = $props();
	const drawing = useDrawing(() => dish.id);
	const strokes = $derived(drawing.strokes);
</script>

{#if dish.canvas === 'paper' || (strokes && !strokes.length)}
	<span class="plate" aria-hidden="true"></span>
{:else}
	<span class="thumb">{#if strokes}<DrawingView {strokes} label="" />{/if}</span>
{/if}
