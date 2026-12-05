<script lang="ts">
	// The Menu: the restaurant's history is its dish list.
	import { reactionOf } from '../core/tables.ts';
	import { app, shortDate } from './app.svelte.ts';
	import Page from './Page.svelte';
	import Thumb from './Thumb.svelte';
</script>

<Page title="The Menu" wide>
	<p class="kicker">{app.data.restaurant.name || 'Your restaurant'}</p>
	{#if !app.data.menu.length}
		<p>The menu starts empty. Finish a session and add the dish you love.</p>
	{/if}
	<div class="cards-grid">{#each app.data.menu as dish (dish.id)}<button type="button" class="note menu-item" onclick={() => app.go({ name: 'dish', id: dish.id })}><Thumb {dish} /><span><strong>{dish.name}</strong><em>{reactionOf(dish.reaction)}</em><small>{shortDate(dish.date)}</small></span></button>{/each}</div>
</Page>
