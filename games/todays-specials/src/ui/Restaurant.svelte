<script lang="ts">
	// Session 0: the restaurant.
	import { onMount } from 'svelte';
	import { deleteDrawing } from '../app/drawings.ts';
	import { activePlace, closePlace, drawingIds, isBlankPlace } from '../core/book.ts';
	import { restaurantName, tagline } from '../core/tables.ts';
	import { app } from './app.svelte.ts';
	import { spark } from './cards.svelte.ts';
	import Confirm from './Confirm.svelte';
	import Flipper from './Flipper.svelte';
	import Page from './Page.svelte';

	let closing = $state(false);
	const place = $derived(activePlace(app.saved));
	// An empty field arrives with an idea. It is saved only when the crew changes it or moves
	// on, so a restaurant that is opened and left alone still goes away.
	let idea = $state({ name: '', tagline: '' });
	let touched = $state({ name: false, tagline: false });
	onMount(() => {
		idea = {
			name: app.data.restaurant.name ? '' : restaurantName(spark()),
			tagline: app.data.restaurant.tagline ? '' : tagline(spark()),
		};
	});
	const shown = (key: 'name' | 'tagline') => (touched[key] || app.data.restaurant[key] ? app.data.restaurant[key] : idea[key]);
	const set = (key: 'name' | 'tagline', value: string) => {
		touched = { ...touched, [key]: true };
		app.update((d) => ({ ...d, restaurant: { ...d.restaurant, [key]: value } }));
	};
	const onward = () => {
		const restaurant = { name: shown('name'), tagline: shown('tagline') };
		app.update((d) => ({ ...d, restaurant }));
		app.go({ name: 'crew' });
	};
	const close = () => {
		const gone = place;
		for (const id of drawingIds([gone])) void deleteDrawing(id);
		app.setStore((s) => closePlace(s, gone.id));
		app.go({ name: 'title' });
	};
</script>

<Page title="Session 0" wide>
	{#snippet footer()}
		<button type="button" class="btn primary big" onclick={onward}>Meet the crew →</button>
	{/snippet}
	<p>Your diner doesn't exist yet. Name it, draw it and hang the sign.</p>
	<div class="cards-grid">
		<section class="note">
			<label for="r-name">Restaurant name</label>
			<input id="r-name" value={shown('name')} maxlength={40} placeholder="Write your own" oninput={(e) => set('name', e.currentTarget.value)} />
			<Flipper reveal label="Flip again" describe="Flip another restaurant name" className="btn" onCard={(c) => set('name', restaurantName(c))} />
		</section>
		<section class="note">
			<label for="r-tag">Tagline</label>
			<textarea id="r-tag" rows={2} value={shown('tagline')} maxlength={90} placeholder="Write your own" oninput={(e) => set('tagline', e.currentTarget.value)}></textarea>
			<Flipper reveal label="Flip again" describe="Flip another tagline" className="btn" onCard={(c) => set('tagline', tagline(c))} />
		</section>
	</div>
	<p class="hint">On paper: sketch the front of your restaurant. A sign, a door, a window.</p>
	{#if !isBlankPlace(place)}
		<button type="button" class="link close-place" onclick={() => (closing = true)}>Close this restaurant for good</button>
	{/if}
	{#if closing}
		<Confirm
			title="Close it for good?"
			text={`${app.data.restaurant.name || 'This restaurant'} goes, with its crew, Menu, drawings, chalkboard and any session in progress.`}
			yes="Close it"
			onClose={() => (closing = false)}
			onYes={close}
		/>
	{/if}
</Page>
