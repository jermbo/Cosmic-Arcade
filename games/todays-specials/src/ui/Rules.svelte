<script lang="ts">
	// The rules, inside the app: the short version, the chapters and the way to the printed book.
	import { app } from './app.svelte.ts';
	import { CHAPTERS } from './chapters.ts';
	import Page from './Page.svelte';
</script>

<Page title="The rules" wide>
	<section class="note short-rules">
		<strong>The short version</strong>
		<ol class="steps">
			<li><b>Job.</b> Four flips: client, event, location and urgency.</li>
			<li><b>Explore.</b> Each flip is a situation. Answer its question. An ingredient you get comes with a name you can change.</li>
			<li><b>Cook.</b> One card for each ingredient, one cook at a time, 30 seconds each.</li>
			<li><b>Present.</b> Pitch the dish in character, then flip for the client's reaction.</li>
		</ol>
		<p class="hint">Playing alone works the same way. Rather flip real cards? Turn on "My own deck" in Settings.</p>
	</section>

	<a class="print-card" href="print.html"><strong>Print the book</strong><span>The whole zine, cut-out cards and a pocket guide that folds from one sheet.</span></a>

	<h2>Chapters</h2>
	<ol class="cards-grid chapters">
		{#each CHAPTERS as c, i (c.id)}
			<li>
				<button type="button" class="note" onclick={() => app.go({ name: 'chapter', id: c.id })}><strong>{i + 1}. {c.title}</strong><span>{c.summary}</span></button>
			</li>
		{/each}
	</ol>
</Page>
