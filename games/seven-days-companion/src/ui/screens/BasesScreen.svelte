<script module lang="ts">
	/** Stays when the player goes to another screen and back. */
	let tab = $state<'yours' | 'samples'>('yours');
</script>

<script lang="ts">
	// All saved bases side by side, the samples, and new ideas.
	import { SAMPLES } from '../../engine/samples.ts';
	import type { SampleDay, SampleGroup } from '../../engine/samples.ts';
	import { standOf } from '../../engine/save.ts';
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
	import SampleCard from '../parts/SampleCard.svelte';
	import Segments from '../parts/Segments.svelte';
	import Sheet from '../parts/Sheet.svelte';

	const GROUPS: { group: SampleGroup; title: string }[] = [
		{ group: 'Journey', title: 'Five hordes: watch a base grow' },
		{ group: 'Early', title: 'Early game, small and cheap' },
		{ group: 'Mid', title: 'Mid game, high up' },
		{ group: 'Late', title: 'Late game, everything on it' },
	];

	let summaries = $state.raw<ReadonlyMap<Design, Summary>>(new Map());

	$effect(() => {
		const lastDays = store.lines.map((line) => line.days.at(-1)!);
		const { data } = settings;
		let isOld = false;
		summaries = new Map();
		void (async () => {
			for (const design of lastDays) {
				const summary = await askEach('summary', design.grid, data, standOf(design), design.sides);
				if (isOld) return;
				summaries = new Map(summaries).set(design, summary);
			}
		})();
		return () => (isOld = true);
	});

	function open(design: Design) {
		store.show(design.id);
		start();
	}

	function use(name: string, days: SampleDay[]) {
		store.addSample(name, days);
		tab = 'yours';
		start();
	}

	function start() {
		workspace.reset();
		router.go('build');
	}
</script>

<div class="bases">
	<header class="bases__head">
		<Segments label="Which bases" value={tab} options={[{ value: 'yours', label: 'Your bases' }, { value: 'samples', label: 'Samples' }]} choose={(next) => (tab = next)} />
		<button class="btn btn--go" onclick={() => router.openSheet('idea')}><Icon name="plus" />New base</button>
	</header>
	{#if tab === 'yours'}
		<ul class="cards">
			{#each store.lines as line (line.id)}
				<DesignCard {line} summary={summaries.get(line.days.at(-1)!)} isOpen={line.id === store.open.line} {open} />
			{/each}
		</ul>
	{:else}
		{#each GROUPS as { group, title } (group)}
			<section class="stack">
				<h2>{title}</h2>
				<ul class="cards">
					{#each SAMPLES as sample (sample.id)}
						{#if sample.group === group}<SampleCard {sample} use={(days) => use(sample.name, days)} />{/if}
					{/each}
				</ul>
			</section>
		{/each}
	{/if}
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
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem 1rem;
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
