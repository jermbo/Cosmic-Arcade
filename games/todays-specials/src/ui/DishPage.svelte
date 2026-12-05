<script lang="ts">
	// One dish on the Menu.
	import { deleteDrawing } from '../app/drawings.ts';
	import { cookingOf, reactionOf } from '../core/tables.ts';
	import { app, shortDate } from './app.svelte.ts';
	import Confirm from './Confirm.svelte';
	import DrawingView from './DrawingView.svelte';
	import { useDrawing } from './drawing.svelte.ts';
	import JobCard from './JobCard.svelte';
	import Page from './Page.svelte';
	import PlayingCard from './PlayingCard.svelte';
	import PosterButton from './PosterButton.svelte';

	let { id }: { id: string } = $props();
	let removing = $state(false);
	const dish = $derived(app.data.menu.find((d) => d.id === id));
	const drawing = useDrawing(() => id);

	const takeOff = (dishId: string) => {
		app.go({ name: 'menu' });
		void deleteDrawing(dishId);
		app.update((d) => ({ ...d, menu: d.menu.filter((x) => x.id !== dishId) }));
	};
</script>

{#if !dish}
	<Page title="The Menu">That dish is not on the Menu.</Page>
{:else}
	<Page title={dish.name} wide>
		<p class="kicker">{shortDate(dish.date)} · {dish.players.join(', ')}</p>
		<div class="split">
			<div class="stack">
				{#if dish.canvas === 'screen'}
					<div class="dish-art">{#if drawing.strokes}<DrawingView strokes={drawing.strokes} />{/if}</div>
				{:else}
					<p class="paper-note">Drawn on paper.</p>
				{/if}
				<PosterButton {dish} />
			</div>
			<div class="stack">
				<h2>The client's reaction</h2>
				<p class="big-text">{reactionOf(dish.reaction)}</p>
				{#if dish.reactionNote}
					<p class="twist">{dish.reactionNote}</p>
				{/if}
				<h2>The job</h2>
				<JobCard job={dish.job} />
				<h2>What went in</h2>
				<ul class="cooked">
					{#each dish.cards as card, i (i)}
						{@const c = cookingOf(card)}
						<li>
							<PlayingCard {card} small />
							<span>{#if dish.ingredients[i]}<strong class="ingredient">{dish.ingredients[i]}</strong>{/if} <strong>{c.prompt}</strong> {c.how}</span>
						</li>
					{/each}
				</ul>
				<button type="button" class="btn danger" onclick={() => (removing = true)}>Take it off the Menu</button>
			</div>
		</div>
		{#if removing}
			{@const dishId = dish.id}
			<Confirm title="Take it off?" text={`${dish.name} and its drawing will be gone for good.`} yes="Take it off" onClose={() => (removing = false)} onYes={() => takeOff(dishId)} />
		{/if}
	</Page>
{/if}
