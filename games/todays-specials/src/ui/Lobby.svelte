<script lang="ts">
	// The front door: your restaurants.
	import type { Place } from '../core/book.ts';
	import { MAX_PLACES, switchPlace } from '../core/book.ts';
	import { app, openNew } from './app.svelte.ts';
	import Basics from './Basics.svelte';
	import Front from './Front.svelte';
	import { STEP_NAME } from './steps.ts';

	let { installable, onInstall }: { installable: boolean; onInstall: () => void } = $props();

	/** Where a restaurant stands, in a line. */
	function standing(place: Place) {
		const { session, history, menu } = place;
		if (session) return `Paused while ${STEP_NAME[session.step]}: ${session.players.join(', ')}`;
		if (history.length) return `Ready for a job. ${menu.length} on the Menu.`;
		return 'Ready for the first job.';
	}

	const enter = (id: string) => {
		app.setStore((s) => switchPlace(s, id));
		app.go({ name: 'home' });
	};
</script>

<main class="page title lobby">
	<Front sign="" {installable} {onInstall}>
		<h2>Your restaurants</h2>
		<ul class="places">
			{#each app.saved.places as place (place.id)}
				<li>
					<button type="button" class="note place{place.session ? ' paused' : ''}" onclick={() => enter(place.id)}><strong>{place.restaurant.name || 'A restaurant with no name'}</strong><span>{standing(place)}</span></button>
				</li>
			{/each}
		</ul>
		{#if app.saved.places.length < MAX_PLACES}
			<button type="button" class="btn" onclick={openNew}>Open a new restaurant</button>
		{:else}
			<p class="hint">{MAX_PLACES} restaurants is the most this device keeps.</p>
		{/if}
		<div class="grid2"><Basics /></div>
	</Front>
</main>
