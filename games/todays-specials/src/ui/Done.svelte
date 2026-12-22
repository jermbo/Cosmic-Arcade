<script lang="ts">
	// What comes after: the poster and something new on the chalkboard.
	import { deleteDrawing } from '../app/drawings.ts';
	import type { Dish } from '../core/book.ts';
	import type { ChalkEntry } from '../core/chalk.ts';
	import { app } from './app.svelte.ts';
	import Board from './Board.svelte';
	import PosterButton from './PosterButton.svelte';

	let { dish, entry, kept }: { dish: Dish; entry: ChalkEntry; kept: boolean } = $props();
	const leave = (to: 'home' | 'chalk') => {
		// A dish that stays off the Menu leaves no drawing behind.
		if (!kept) void deleteDrawing(dish.id);
		app.go({ name: to });
	};
</script>

<main class="page">
	<div class="body">
		<h1>{dish.name}</h1>
		<p>{kept ? 'It is on the Menu now.' : 'It stays off the Menu. Make a poster now if you want to keep it.'}</p>
		<PosterButton {dish} />
		<h2>The diner moves on</h2>
		<p>Something new is on the chalkboard.</p>
		<Board entries={[entry]} sessions={app.data.history.length} />
	</div>
	<footer class="foot">
		<button type="button" class="btn primary big" onclick={() => leave('home')}>Back to the diner</button>
		<button type="button" class="btn" onclick={() => leave('chalk')}>See the whole chalkboard</button>
	</footer>
</main>
