<script lang="ts">
	// The roll call before a session.
	import { onMount } from 'svelte';
	import { MAX_PLAYERS, newSession } from '../core/session.ts';
	import { cookName } from '../core/tables.ts';
	import { app, newId } from './app.svelte.ts';
	import { spark } from './cards.svelte.ts';
	import Flipper from './Flipper.svelte';
	import Page from './Page.svelte';

	let names = $state.raw<string[]>(app.data.crew.length ? app.data.crew.map((m) => m.name) : ['']);
	const rename = (at: number, name: string) => (names = names.map((n, i) => (i === at ? name : n)));
	// Nobody stays nameless: an empty line gets a name to keep or change.
	onMount(() => {
		names = names.map((n) => n || cookName(spark()));
	});
	const another = () => {
		const name = cookName(spark());
		names = [...names, name];
	};
	const begin = () => {
		app.update((d) => ({ ...d, session: newSession(newId(), names) }));
		app.go({ name: 'session' });
	};
</script>

<Page title="Who's cooking?">
	{#snippet footer()}
		<button type="button" class="btn primary big" onclick={begin}>{names.length === 1 ? 'Cook solo' : `Open the kitchen (${names.length} cooks)`}</button>
	{/snippet}
	<p>One to six cooks. You take turns in this order.</p>
	<ol class="roll">
		{#each names as name, i (i)}
			<li>
				<input aria-label={`Cook ${i + 1}`} value={name} maxlength={24} placeholder={`Cook ${i + 1}`} oninput={(e) => rename(i, e.currentTarget.value)} />
				<Flipper reveal label="Flip" describe={`Flip a name for cook ${i + 1}`} className="btn small" onCard={(c) => rename(i, cookName(c))} />
				{#if names.length > 1}
					<button type="button" class="btn small" aria-label={`Remove cook ${i + 1}`} onclick={() => (names = names.filter((_, j) => j !== i))}>✕</button>
				{/if}
			</li>
		{/each}
	</ol>
	{#if names.length < MAX_PLAYERS}
		<button type="button" class="btn" onclick={another}>+ Another cook</button>
	{/if}
	{#if !app.data.restaurant.name}
		<p class="hint">Your restaurant has no name yet. <button type="button" class="link" onclick={() => app.go({ name: 'restaurant' })}>Do Session 0 first</button></p>
	{/if}
</Page>
