<script lang="ts">
	// All versions of the open base: fork it, go to another one, and see two of them side by side.
	import { growthOf } from '../../engine/growth.ts';
	import { resizeGrid } from '../../engine/grid.ts';
	import { standOf } from '../../engine/save.ts';
	import type { Design } from '../../engine/save.ts';
	import { countChanges, parentOf, sameDayOf } from '../../engine/versions.ts';
	import type { Line } from '../../engine/versions.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { versions } from '../../state/versions.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import { askEach } from '../../worker/client.ts';
	import type { Summary } from '../../worker/jobs.ts';
	import DesignPicture from '../parts/DesignPicture.svelte';
	import Icon from '../parts/Icon.svelte';
	import { factsOf } from '../summary-text.ts';
	import { count } from '../words.ts';

	const day = $derived(store.open.day);
	const other = $derived(versions.compared && sameDayOf(versions.compared, day));
	const changes = $derived(other && countChanges(growthOf(resizeGrid(other.grid, store.grid.size).grid, store.grid)));

	/** The open base and the other one, in this order. */
	let summaries = $state.raw<[Summary, Summary] | null>(null);

	$effect(() => {
		const [open, compared] = [store.open, other];
		const { data } = settings;
		let isOld = false;
		summaries = null;
		if (!compared) return;
		const ask = (design: Design) => askEach('summary', design.grid, data, standOf(design), design.sides);
		void Promise.all([ask(open), ask(compared)]).then((found) => {
			if (!isOld) summaries = found;
		});
		return () => (isOld = true);
	});

	const rows = $derived.by(() => {
		if (!summaries) return [];
		const [here, there] = summaries.map((summary) => factsOf(summary, settings.data));
		return here.map((fact, at) => ({ here: fact, there: there[at] }));
	});

	function originText(line: Line): string {
		const parent = parentOf(store.family, line);
		return parent ? `Fork of ${parent.name}` : 'The first one';
	}

	function fork() {
		workspace.cancel();
		store.fork(versions.openLine);
		versions.compareWith(null);
	}

	function open(line: Line) {
		workspace.cancel();
		store.show(sameDayOf(line, day).id);
	}

	function showDifferences() {
		versions.compareWith(versions.compared);
		workspace.showsGrowth = true;
		router.go('build');
	}
</script>

<section class="stack">
	<div class="fork">
		<button class="btn btn--go" onclick={fork}><Icon name="fork" />Fork {store.open.name}</button>
		<p class="mute">You get a copy to change. The base that it comes from stays as it is.</p>
	</div>

	<ul class="versions">
		{#each store.family as line (line.id)}
			{const design = $derived(sameDayOf(line, day))}
			{const isOpen = $derived(line.id === store.open.line)}
			<li class={['version', isOpen && 'version--open']}>
				<button class="version__picture" onclick={() => open(line)} aria-label="Open {line.name}" aria-current={isOpen}><DesignPicture grid={design.grid} stand={standOf(design)} /></button>
				<div class="version__text">
					<h3>{line.name}</h3>
					<p class="mute">{originText(line)}</p>
					<div class="row">
						{#if isOpen}
							<strong class="version__here">Open now</strong>
						{:else}
							<button class="btn" onclick={() => open(line)}>Open</button>
							<button class="btn" aria-pressed={line.id === versions.compared?.id} onclick={() => versions.compareWith(line)}>Compare</button>
						{/if}
					</div>
				</div>
			</li>
		{/each}
	</ul>

	{#if other}
		<h3>Side by side</h3>
		<table class="table">
			<thead><tr><th scope="col"><span class="hidden-label">What</span></th><th scope="col">{store.open.name}</th><th scope="col">{other.name}</th></tr></thead>
			<tbody>
				{#each rows as { here, there } (here.name)}
					<tr class={{ 'table__same': here.text === there.text }}><th scope="row">{here.name}</th><td class={here.look}>{here.text}</td><td class={there.look}>{there.text}</td></tr>
				{:else}
					<tr><td colspan="3">Checking…</td></tr>
				{/each}
			</tbody>
		</table>
		<button class="btn" disabled={!changes} onclick={showDifferences}><Icon name="eye" />{changes ? `Show the ${count(changes, 'block')} that differ` : 'No block differs yet'}</button>
	{/if}
</section>

<style>
	.fork {
		display: grid;
		gap: 0.4rem;
	}

	.versions {
		display: grid;
		gap: 0.6rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.version {
		display: grid;
		grid-template-columns: minmax(6.5rem, 2fr) 3fr;
		border: var(--edge);
		border-radius: var(--corner);
		overflow: hidden;
	}

	.version--open {
		outline: 4px solid var(--hi);
		outline-offset: -2px;
	}

	.version__picture {
		position: relative;
		min-height: 6.5rem;
		padding: 0;
		border: 0;
		border-right: var(--edge);
		background: var(--sky);
		cursor: pointer;
	}

	.version__picture > :global(*) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.version__text {
		display: grid;
		gap: 0.35rem;
		align-content: center;
		padding: 0.6rem 0.7rem;
	}

	.version__text h3 {
		overflow-wrap: anywhere;
	}

	.version__here {
		font: 600 1.05rem/44px var(--head);
	}

	.table {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
	}

	.table th,
	.table td {
		padding: 0.35rem 0 0.35rem 0.6rem;
		border-bottom: 1px solid color-mix(in srgb, var(--mute) 40%, transparent);
		text-align: right;
		overflow-wrap: anywhere;
	}

	.table thead th {
		font: 700 1.05rem/1.1 var(--head);
		vertical-align: bottom;
	}

	.table tbody th {
		padding-left: 0;
		text-align: left;
		font-weight: 400;
		color: var(--mute);
	}

	.table td {
		font: 700 1.1rem/1.3 var(--head);
	}

	/* What is the same in both steps back, so the differences stand out. */
	.table__same td {
		font-weight: 500;
		opacity: 0.65;
	}
</style>
