<script lang="ts">
	import { router } from '../../state/route.svelte.ts';
	import { typeWords } from '../../state/view.svelte.ts';

	/** The end of a page that you search: the way to the same words in the whole app. */
	let { words, isEmpty }: { words: string; isEmpty: boolean } = $props();

	function open() {
		typeWords('search', words);
		router.go('search');
	}
</script>

{#if words}
	<div class={['everywhere', isEmpty && 'panel panel--padded']}>
		{#if isEmpty}<p role="status">Nothing on this page has “{words}”.</p>{/if}
		<button class="button button--plain" type="button" onclick={open}>Look up “{words}” everywhere</button>
	</div>
{/if}

<style>
	.everywhere {
		display: grid;
		justify-items: start;
		gap: 0.75rem;
		overflow-wrap: anywhere;
	}
</style>
