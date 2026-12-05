<script lang="ts">
	// The name of the dish, and whether it goes on the Menu.
	import { onMount } from 'svelte';
	import { finishSession } from '../core/book.ts';
	import type { Session } from '../core/session.ts';
	import { dishName, reactionOf } from '../core/tables.ts';
	import { app } from './app.svelte.ts';
	import { spark } from './cards.svelte.ts';
	import Dishware from './Dishware.svelte';
	import Flipper from './Flipper.svelte';

	let { s }: { s: Session } = $props();
	let name = $state('');
	// A name is ready on arrival, to keep, flip again or replace.
	onMount(() => {
		name = dishName(spark());
	});
	const finish = (keep: boolean) => {
		const result = finishSession(app.data, name, keep);
		if (!result) return;
		app.update(() => result.data);
		app.go({ name: 'done', dish: result.dish, entry: result.entry, kept: keep });
	};
</script>

<div class="body">
	<h2>What's it called?</h2>
	{#if s.reaction}
		<p class="twist">{reactionOf(s.reaction)}</p>
	{/if}
	<div class="split">
		<Dishware {s} />
		<div class="stack">
			<section class="note">
				<label for="dish-name">Dish name</label>
				<input id="dish-name" value={name} maxlength={48} placeholder="The Unnamed Dish" oninput={(e) => (name = e.currentTarget.value)} />
				<Flipper reveal label="Flip again" className="btn" onCard={(c) => (name = dishName(c))} />
			</section>
			<p>Did the group love it? Then it goes on the Menu.</p>
		</div>
	</div>
</div>
<footer class="foot">
	<button type="button" class="btn primary big" onclick={() => finish(true)}>Add it to the Menu</button>
	<button type="button" class="btn" onclick={() => finish(false)}>Leave it off the Menu</button>
</footer>
