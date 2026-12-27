<script lang="ts">
	import { addUp } from '../../engine/cost.ts';
	import { analysis } from '../../state/analysis.svelte.ts';
	import { store } from '../../state/designs.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import Segments from '../parts/Segments.svelte';
	import { count, fittingsText, numberText } from '../words.ts';

	let showsAll = $state(false);
	/** After the first horde, only the new work costs something. */
	const cost = $derived(showsAll || !analysis.growthCost ? analysis.cost : analysis.growthCost);
	const hasLater = $derived(cost.upgrades.some((amount) => amount > 0));
	const isGrowth = $derived(cost === analysis.growthCost);
	const total = $derived(addUp(cost.first, cost.upgrades));
	const fittings = $derived(fittingsText(cost.fittings));
</script>

<section class="stack">
	<h2>What it costs</h2>
	{#if store.dayBefore}
		<Segments label="What to count" value={isGrowth ? 'new' : 'all'} options={[{ value: 'new', label: `New for day ${store.open.day}` }, { value: 'all', label: 'Whole base' }]} choose={(value) => (showsAll = value === 'all')} />
	{/if}
	<table class="cost">
		{#if hasLater}
			<thead><tr><th scope="col"><span class="hidden-label">Material</span></th><th scope="col">{isGrowth ? 'New blocks' : 'First'}</th><th scope="col">Upgrades</th><th scope="col">All</th></tr></thead>
		{/if}
		<tbody>
			{#each settings.data.materials as material, position (material.name)}
				<tr class={{ cost__none: !total[position] }}>
					<th scope="row"><i style:background={material.color}></i>{material.addName}</th>
					{#if hasLater}<td>{numberText(cost.first[position])}</td><td>{numberText(cost.upgrades[position])}</td>{/if}
					<td class="cost__total">{numberText(total[position])}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="mute">For {count(cost.blocks, isGrowth ? 'new block' : 'block')}{#if isGrowth && analysis.growth?.upgraded.length}{' '}and {count(analysis.growth.upgraded.length, 'stronger one')}{/if}.{#if fittings}{' '}Also make or find: {fittings}. Their recipes are not in here.{/if}</p>
</section>

<style>
	.cost {
		width: 100%;
		border-collapse: collapse;
	}

	.cost th,
	.cost td {
		padding: 0.45rem 0;
		border-bottom: 1px solid color-mix(in srgb, var(--mute) 40%, transparent);
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	.cost thead th {
		font: 600 0.9375rem/1 var(--head);
		color: var(--mute);
	}

	.cost tbody th {
		text-align: left;
		font-weight: 400;
	}

	.cost i {
		display: inline-block;
		width: 0.9rem;
		height: 0.9rem;
		margin-right: 0.5rem;
		border: 1.5px solid #14100f;
		vertical-align: -0.08rem;
	}

	.cost__total {
		font: 700 1.3rem/1 var(--head);
	}

	.cost__none {
		opacity: 0.5;
	}
</style>
