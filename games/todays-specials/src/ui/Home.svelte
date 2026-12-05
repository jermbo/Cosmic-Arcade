<script lang="ts">
	// The home screen of one restaurant.
	import { deleteDrawing } from '../app/drawings.ts';
	import { app, openNew } from './app.svelte.ts';
	import Basics from './Basics.svelte';
	import Confirm from './Confirm.svelte';
	import Front from './Front.svelte';
	import { STEP_NAME } from './steps.ts';

	let { installable, onInstall }: { installable: boolean; onInstall: () => void } = $props();

	let dropping = $state(false);
	const data = $derived(app.data);
	const session = $derived(data.session);
	const restaurant = $derived(data.restaurant);
	const only = $derived(app.saved.places.length === 1);
	// Nothing here yet: lead to Session 0, and keep the empty rooms out of the way.
	const isNew = $derived(!session && !restaurant.name && !data.crew.length && !data.history.length);

	const drop = (id: string) => {
		void deleteDrawing(id);
		app.update((d) => ({ ...d, session: null }));
	};
</script>

<main class="page title">
	<Front sign={restaurant.name} tagline={restaurant.tagline} {installable} {onInstall}>
		{#snippet top()}
			{#if !only}
				<div class="switcher">
					<button type="button" class="btn small" onclick={() => app.go({ name: 'title' })}>← All restaurants</button>
				</div>
			{/if}
		{/snippet}
		{#if isNew}
			<button type="button" class="btn primary big" onclick={() => app.go({ name: 'restaurant' })}>Start with Session 0</button>
			<p class="hint">Name your restaurant and meet your crew. It takes a few minutes.</p>
			<button type="button" class="link" onclick={() => app.go({ name: 'start' })}>Skip and play now</button>
		{:else if session}
			<button type="button" class="btn primary big" onclick={() => app.go({ name: 'session' })}>Continue: {STEP_NAME[session.step]}</button>
			<button type="button" class="btn" onclick={() => (dropping = true)}>Throw this session away</button>
		{:else}
			<button type="button" class="btn primary big" onclick={() => app.go({ name: 'start' })}>New session</button>
		{/if}
		<div class="grid2">
			{#if !isNew}
				<button type="button" class="btn" onclick={() => app.go({ name: 'restaurant' })}>{restaurant.name ? 'Restaurant' : 'Session 0'}</button>
				<button type="button" class="btn" onclick={() => app.go({ name: 'crew' })}>Crew{data.crew.length ? ` (${data.crew.length})` : ''}</button>
				<button type="button" class="btn" onclick={() => app.go({ name: 'menu' })}>The Menu{data.menu.length ? ` (${data.menu.length})` : ''}</button>
				<button type="button" class="btn board-btn" onclick={() => app.go({ name: 'chalk' })}>Chalkboard{data.chalk.length ? ` (${data.chalk.length})` : ''}</button>
			{/if}
			<Basics />
		</div>
		{#if only && !isNew}
			<button type="button" class="btn" onclick={openNew}>Open another restaurant</button>
		{/if}
	</Front>
	{#if dropping && session}
		{@const id = session.id}
		<Confirm title="Throw it away?" text="The session in progress and its drawing will be gone." yes="Throw it away" onClose={() => (dropping = false)} onYes={() => drop(id)} />
	{/if}
</main>
