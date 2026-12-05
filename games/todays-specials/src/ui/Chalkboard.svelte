<script lang="ts">
	import { app } from './app.svelte.ts';
	import Board from './Board.svelte';
	import Page from './Page.svelte';
</script>

<Page title="Chalkboard" wide>
	{#if app.data.chalk.length}
		<Board entries={[...app.data.chalk].reverse()} sessions={app.data.history.length} />
	{:else}
		<div class="board">
			<p class="chalk">The chalk is blank. Finish a session.</p>
		</div>
	{/if}
</Page>
