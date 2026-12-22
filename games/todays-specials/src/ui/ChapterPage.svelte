<script lang="ts">
	// One chapter of the rulebook, with the way to the one before and the one after.
	import { app } from './app.svelte.ts';
	import { CHAPTERS } from './chapters.ts';
	import Markdown from './Markdown.svelte';
	import Page from './Page.svelte';

	let { id }: { id: string } = $props();
	const at = $derived(CHAPTERS.findIndex((c) => c.id === id));
	const current = $derived(CHAPTERS[at]);
	const previous = $derived(CHAPTERS[at - 1]);
	const next = $derived(CHAPTERS[at + 1]);
</script>

{#if !current}
	<Page title="The rules">That chapter is not in the book.</Page>
{:else}
	{#key id}
		<Page title={current.title}>
			{#snippet footer()}
				{#if previous}
					<button type="button" class="btn" onclick={() => app.go({ name: 'chapter', id: previous.id })}>← {previous.title}</button>
				{/if}
				{#if next}
					<button type="button" class="btn primary" onclick={() => app.go({ name: 'chapter', id: next.id })}>{next.title} →</button>
				{/if}
			{/snippet}
			<article class="reading">
				<Markdown blocks={current.blocks} />
			</article>
		</Page>
	{/key}
{/if}
