<script lang="ts">
	// Will it stand? The answer, the help, and the weak spots.
	import { spotOf } from '../../engine/grid.ts';
	import { analysis } from '../../state/analysis.svelte.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { router } from '../../state/router.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { workspace } from '../../state/workspace.svelte.ts';
	import Segments from '../parts/Segments.svelte';
	import { count, placeText } from '../words.ts';
	import { verdictOf } from '../verdict.ts';

	const report = $derived(analysis.stability);
	const verdict = $derived(verdictOf(report));
	let message = $state('');

	$effect(() => {
		void store.open.id;
		message = '';
	});

	const text = $derived.by(() => {
		if (!report?.blocks) return 'Draw some blocks, or make a base in Bases.';
		if (report.falls) return 'The red blocks are too far from a pillar, or carry too much.';
		if (report.close) return `${count(report.close, 'block uses', 'blocks use')} more than 75% of the limit. Test it in a creative world first.`;
		return `${count(report.blocks, 'block')} checked, with room to spare.`;
	});

	function show(index: number) {
		analysis.shownSpot = index;
		workspace.layer = spotOf(store.open.grid.size, index).z;
		// On a phone the sheet covers the base.
		if (router.sheet) router.closeSheet();
	}
</script>

<section class="stack">
	{#if analysis.hasUpgrades}
		<Segments label="Which build" value={workspace.stage} options={[{ value: 'first', label: 'First build' }, { value: 'last', label: 'After upgrades' }]} choose={(stage) => (workspace.stage = stage)} />
		{#if analysis.fallsInOther}
			<p class="is-danger">{count(analysis.fallsInOther, 'block falls', 'blocks fall')} {workspace.stage === 'first' ? 'after the upgrades' : 'in the first build'}.</p>
		{/if}
	{/if}
	<div aria-live="polite">
		<p class="verdict verdict--{verdict.look}">{verdict.long}</p>
		<p>{text}</p>
		{#if message}<p class="message">{message}</p>{/if}
	</div>
	<div class="row">
		{#if report?.falls}
			<button class="btn btn--go" disabled={analysis.isBusy} onclick={async () => (message = await analysis.addPillars())}>Add {settings.data.materials[workspace.material].name.toLowerCase()} pillars for me</button>
		{/if}
		{#if report?.blocks}
			<button class="btn" disabled={analysis.isBusy} onclick={() => analysis.findWeakSpots()}>{analysis.isBusy ? 'Working…' : 'Find weak spots'}</button>
			<button class="btn" aria-pressed={workspace.showsStability} onclick={() => (workspace.showsStability = !workspace.showsStability)}>Show the colors</button>
		{/if}
	</div>
	{#if workspace.showsStability}
		<ul class="legend">
			<li><i style:background="#fff"></i>On a pillar</li>
			<li><i style:background="#4fb36e"></i>Safe</li>
			<li><i style:background="#f5b915"></i>Close to the limit</li>
			<li><i style:background="#e5352b"></i>Falls</li>
		</ul>
	{/if}
	{#if analysis.weakSpots}
		{#if analysis.weakSpots.length}
			<p>When zombies break this one block:</p>
			<ul class="spots">
				{#each analysis.weakSpots as spot (spot.index)}
					<li>
						<button class="btn" aria-pressed={analysis.shownSpot === spot.index} onclick={() => show(spot.index)}>
							<strong>{count(spot.falls, 'more falls', 'more fall')}</strong><span>{placeText(store.open.grid.size, spot.index)}</span>
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p>No single block near the ground brings anything down.</p>
		{/if}
	{/if}
	<p class="mute">This is an estimate. The game can be stricter.</p>
</section>

<style>
	.verdict {
		font: 700 1.9rem/1.05 var(--head);
	}

	.verdict--danger {
		color: var(--danger);
	}

	.verdict--warn {
		color: var(--warn);
	}

	.verdict--safe {
		color: var(--safe);
	}

	.message {
		margin-top: 0.4rem;
		font-weight: 600;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.9rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 0.9375rem;
	}

	.legend i {
		display: inline-block;
		width: 0.9rem;
		height: 0.9rem;
		margin-right: 0.35rem;
		border: 1.5px solid #14100f;
		vertical-align: -0.1rem;
	}

	.spots {
		display: grid;
		gap: 0.45rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.spots .btn {
		display: flex;
		justify-content: space-between;
		width: 100%;
		text-align: left;
	}

	.spots span {
		font: 400 0.9rem/1.2 var(--body);
	}
</style>
