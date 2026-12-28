<script lang="ts">
	// The base over time: one card for each horde, and what it takes to get from one to the next.
	import { addUp, costOfGrowth, costOf } from '../../engine/cost.ts';
	import { resizeGrid } from '../../engine/grid.ts';
	import { finished, growthOf } from '../../engine/growth.ts';
	import { standOf } from '../../engine/save.ts';
	import type { Design } from '../../engine/save.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { versions } from '../../state/versions.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import DesignPicture from '../parts/DesignPicture.svelte';
	import Icon from '../parts/Icon.svelte';
	import { count, materialsText } from '../words.ts';

	let deletingId = $state('');

	const cards = $derived(
		store.days.map((design, at) => {
			const last = store.days[at - 1];
			if (!last) return { design, changes: count(costOf(design.grid.cells, settings.data).blocks, 'block'), gather: gatherText(design) };
			const before = resizeGrid(finished(last.grid), design.grid.size).grid;
			const growth = growthOf(before, design.grid);
			const parts = [
				growth.added.length && `${count(growth.added.length, 'new block')}`,
				growth.upgraded.length && `${count(growth.upgraded.length, 'block')} made stronger`,
				growth.removed.length && `${count(growth.removed.length, 'block')} out`,
			].filter(Boolean);
			const { first, upgrades } = costOfGrowth(before, design.grid, growth, settings.data);
			return { design, changes: parts.join(', ') || `The same as day ${last.day}`, gather: materialsText(addUp(first, upgrades), settings.data) };
		}),
	);
	const nextDay = $derived(store.days.at(-1)!.day + settings.data.hordeEvery);

	function gatherText(design: Design): string {
		const { first, upgrades } = costOf(design.grid.cells, settings.data);
		return materialsText(addUp(first, upgrades), settings.data);
	}

	function open(design: Design) {
		workspace.cancel();
		store.show(design.id);
	}

	function plan() {
		workspace.cancel();
		store.addDay();
		versions.compareWith(null);
		workspace.showsGrowth = true;
		router.go('build');
	}

	/** Marks the work since the last horde, and not what differs from a fork. */
	function markNew() {
		versions.compareWith(null);
		workspace.showsGrowth = !workspace.showsGrowth;
		router.go('build');
	}

	function remove(design: Design) {
		if (deletingId === design.id) store.removeDay(design);
		deletingId = deletingId === design.id ? '' : design.id;
	}
</script>

<section class="stack">
	<ol class="days">
		{#each cards as { design, changes, gather } (design.id)}
			{const isOpen = $derived(design.id === store.open.id)}
			<li class={['day', isOpen && 'day--open']}>
				<button class="day__picture" onclick={() => open(design)} aria-label="Open day {design.day}" aria-current={isOpen}><DesignPicture grid={design.grid} stand={standOf(design)} /></button>
				<div class="day__text">
					<h3>Day {design.day}</h3>
					{#if design.note}<p>{design.note}</p>{/if}
					<p class="day__changes">{changes}</p>
					{#if gather}<p class="mute">Gather {gather}.</p>{/if}
					<div class="row">
						{#if !isOpen}<button class="btn" onclick={() => open(design)}>Open</button>{/if}
						{#if store.days.length > 1}<button class="btn" onclick={() => remove(design)}>{deletingId === design.id ? 'Yes, delete this day' : 'Delete'}</button>{/if}
					</div>
				</div>
			</li>
		{/each}
	</ol>
	{#if store.dayBefore}
		<button class="btn" aria-pressed={workspace.showsGrowth} onclick={markNew}><Icon name="eye" />Mark what is new on day {store.open.day}</button>
	{/if}
	<button class="btn btn--go" onclick={plan}><Icon name="plus" />Plan day {nextDay}</button>
	<p class="mute">A new day starts with a copy of your last one. Change it, and Construction shows only the new work.</p>
</section>

<style>
	.days {
		display: grid;
		gap: 0.8rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.day {
		display: grid;
		grid-template-columns: minmax(6.5rem, 2fr) 3fr;
		border: var(--edge);
		border-radius: var(--corner);
		background: var(--panel);
		overflow: hidden;
	}

	.day--open {
		outline: 4px solid var(--hi);
		outline-offset: -2px;
	}

	.day__picture {
		position: relative;
		padding: 0;
		border: 0;
		border-right: var(--edge);
		background: var(--sky);
		cursor: pointer;
	}

	/* The picture fills the card, however long the text is. */
	.day__picture > :global(*) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.day__text {
		display: grid;
		gap: 0.35rem;
		align-content: start;
		padding: 0.7rem;
	}

	.day__changes {
		font: 600 1.1rem/1.2 var(--head);
	}
</style>
