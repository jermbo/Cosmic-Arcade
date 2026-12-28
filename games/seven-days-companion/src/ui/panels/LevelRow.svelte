<script lang="ts">
	// All levels of the base, from the ground up. Each one shows how much of it is built, and opens its next step.
	import { layerName } from '../../engine/grid.ts';
	import { construction } from '../../state/construction.svelte.ts';

	let row = $state<HTMLElement | null>(null);
	const openLevel = $derived(construction.step?.z);

	// The open level goes to the middle of the row.
	$effect(() => {
		void openLevel;
		const button = row?.querySelector<HTMLElement>('[aria-current]');
		if (row && button) row.scrollTo({ left: button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2 });
	});
</script>

<div class="levels" bind:this={row} role="group" aria-label="Levels">
	{#each construction.levels as { z, progress, stepAt } (z)}
		<button class="levels__level" aria-current={z === openLevel ? 'step' : undefined} onclick={() => construction.goTo(stepAt)} aria-label="Level {layerName(z)}, {Math.round(progress * 100)}% built">
			{layerName(z)}<i style:transform="scaleX({progress})"></i>
		</button>
	{/each}
</div>

<style>
	.levels {
		position: relative;
		display: flex;
		gap: 0.3rem;
		overflow-x: auto;
		scrollbar-width: none;
	}

	.levels__level {
		position: relative;
		flex: 1 0 44px;
		max-width: 4.5rem;
		min-height: 44px;
		padding: 0 0 5px;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--soft);
		font: 700 1.15rem/1 var(--head);
		overflow: hidden;
		cursor: pointer;
	}

	.levels__level[aria-current] {
		background: var(--hi);
		color: var(--hi-ink);
	}

	.levels__level:focus-visible {
		outline-offset: -3px;
	}

	.levels__level i {
		position: absolute;
		inset: auto 0 0;
		height: 7px;
		background: #4fb36e;
		transform-origin: left;
		transition: transform 200ms ease-out;
	}
</style>
