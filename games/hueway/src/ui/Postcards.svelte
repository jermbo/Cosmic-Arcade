<!-- The postcard album: every route and its places. -->
<script lang="ts">
	import type { EndlessSave } from '../app/save.ts';
	import { ALL_POSTCARDS, ROUTES, arrivals, postcardId, routeOf } from '../core/places.ts';
	import Icon from './Icon.svelte';
	import Postcard from './Postcard.svelte';

	let { endless, onBack }: { endless: EndlessSave; onBack: () => void } = $props();

	let open = $state<string | null>(null);
	const big = $derived(ALL_POSTCARDS.find((c) => c.id === open));
</script>

<main class="menu page">
	<header class="bar">
		<button type="button" class="icon-btn" onclick={onBack} aria-label="Back">
			<Icon name="back" />
		</button>
		<div class="bar-title">
			<b>Postcards</b>
			<span>{endless.postcards.length} of {ALL_POSTCARDS.length}</span>
		</div>
	</header>
	<p class="lead">Each Road trip follows a route. Reach a place to get its postcard. Reach the last place to finish the trip, and the next trip takes a new route.</p>
	{#each ROUTES as route (route.id)}
		{@const at = arrivals(route)}
		{@const mine = route.places.filter((pl) => endless.postcards.includes(postcardId(route, pl))).length}
		{@const now = routeOf(endless.trip).id === route.id}
		<section class="album-route">
			<h2>{route.name}<small>{now ? 'On the road · ' : ''}{mine}/{route.places.length}</small></h2>
			<div class="album-grid">
				{#each route.places as pl, i (postcardId(route, pl))}
					{@const id = postcardId(route, pl)}
					{#if endless.postcards.includes(id)}
						<button type="button" class="album-slot" onclick={() => (open = id)} aria-label={`Postcard from ${pl.name}`}>
							<Postcard place={pl} at={at[i]} />
						</button>
					{:else}
						<span class="album-slot">
							<Postcard place={pl} at={at[i]} locked />
						</span>
					{/if}
				{/each}
			</div>
		</section>
	{/each}
	{#if big}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="sheet-back" onclick={() => (open = null)}>
			<div class="postcard-view" role="dialog" aria-modal="true" aria-label={`Postcard from ${big.place.name}`}>
				<Postcard place={big.place} at={big.at} className="tossed" />
				<p>{big.route.name} · stop {big.at}</p>
			</div>
		</div>
	{/if}
</main>
