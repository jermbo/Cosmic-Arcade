<script lang="ts">
	// All saved designs side by side, and new ideas.
	import type { Design } from '../../engine/save.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import { askEach } from '../../worker/client.ts';
	import type { Summary } from '../../worker/jobs.ts';
	import IdeaPanel from '../panels/IdeaPanel.svelte';
	import DesignCard from '../parts/DesignCard.svelte';
	import Icon from '../parts/Icon.svelte';
	import Sheet from '../parts/Sheet.svelte';

	let summaries = $state.raw<ReadonlyMap<Design, Summary>>(new Map());

	$effect(() => {
		const { designs } = store;
		const { data } = settings;
		let isOld = false;
		summaries = new Map();
		void (async () => {
			for (const design of designs) {
				const summary = await askEach('summary', design.grid, data, design.spot, design.sides);
				if (isOld) return;
				summaries = new Map(summaries).set(design, summary);
			}
		})();
		return () => (isOld = true);
	});

	function open(design: Design) {
		store.show(design.id);
		workspace.reset();
		router.go('design');
	}
</script>

<div class="bases">
	<header class="bases__head">
		<h2>Your bases</h2>
		<button class="btn btn--go" onclick={() => router.openSheet('idea')}><Icon name="plus" />New base</button>
	</header>
	<section>
		<ul class="cards">
			{#each store.designs as design (design.id)}
				<DesignCard {design} summary={summaries.get(design)} isOpen={design.id === store.open.id} open={() => open(design)} />
			{/each}
		</ul>
	</section>
</div>

{#if router.sheet === 'idea'}
	<Sheet title="New base"><IdeaPanel /></Sheet>
{/if}

<style>
	.bases {
		height: 100%;
		padding: 1rem 0.9rem 2rem;
		overflow-y: auto;
		overscroll-behavior: contain;
		display: grid;
		gap: 1rem;
		align-content: start;
	}

	.bases > * {
		width: min(100%, 90rem);
		margin-inline: auto;
	}

	.bases__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
		gap: 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
