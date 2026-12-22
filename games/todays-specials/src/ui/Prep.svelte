<script lang="ts">
	// Back in the kitchen: the ingredients, the turn order and where to draw.
	import type { Session as SessionData } from '../core/session.ts';
	import { addMissed, cookIngredient, cookPlayer, cookTotal, dropIngredient, isSolo, renameIngredient, startCooking } from '../core/session.ts';
	import { ingredientName } from '../core/tables.ts';
	import { app } from './app.svelte.ts';
	import { spark } from './cards.svelte.ts';
	import Flipper from './Flipper.svelte';

	let { s }: { s: SessionData } = $props();
	const total = $derived(cookTotal(s));
	const found = $derived(s.explore.found);

	const addOne = () => {
		const name = ingredientName(spark());
		app.updateSession((x) => addMissed(x, name));
	};
</script>

<div class="body">
	<h2>Time to cook</h2>
	<p>{found.length === 0 ? 'You found nothing. You still get one cooking card, so there is a dish.' : `${found.length} ${found.length === 1 ? 'ingredient' : 'ingredients'}, so ${total} cooking ${total === 1 ? 'card' : 'cards'}.`} Each card is 30 seconds of drawing.</p>
	<ol class="roll">
		{#each found as name, i (i)}
			<li>
				<input aria-label={`Ingredient ${i + 1}`} value={name} maxlength={40} placeholder={`Ingredient ${i + 1}`} oninput={(event) => app.updateSession((x) => renameIngredient(x, i, event.currentTarget.value))} />
				<Flipper label="Flip" describe={`Flip another name for ingredient ${i + 1}`} className="btn small" onCard={(card) => app.updateSession((x) => renameIngredient(x, i, ingredientName(card)))} />
				<button type="button" class="btn small" aria-label={`Take ingredient ${i + 1} out of the bag`} onclick={() => app.updateSession((x) => dropIngredient(x, i))}>✕</button>
			</li>
		{/each}
	</ol>
	<button type="button" class="btn" onclick={addOne}>+ One we missed</button>
	{#if !isSolo(s)}
		<h3>Turn order</h3>
		<ol class="order">
			{#each Array.from({ length: total }, (_, i) => i) as i (i)}
				{@const item = cookIngredient(s, i)}
				<li>{cookPlayer(s, i)}{#if item}{`: ${item}`}{/if}</li>
			{/each}
		</ol>
	{/if}
	<h3>Where do you draw?</h3>
</div>
<footer class="foot">
	<button type="button" class="btn primary big" onclick={() => app.updateSession((x) => startCooking(x, 'screen'))}>Draw on this screen</button>
	<button type="button" class="btn big" onclick={() => app.updateSession((x) => startCooking(x, 'paper'))}>Draw on paper</button>
</footer>
