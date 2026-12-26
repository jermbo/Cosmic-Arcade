<script lang="ts">
	import { addUp } from '../../engine/cost.ts';
	import { analysis } from '../../state/analysis.svelte.ts';
	import { settings } from '../../state/settings.svelte.ts';
	import { count, fittingsText, numberText } from '../words.ts';

	const cost = $derived(analysis.cost);
	const total = $derived(addUp(cost.first, cost.upgrades));
	const fittings = $derived(fittingsText(cost.fittings));
</script>

<section class="stack">
	<h2>What it costs</h2>
	<table class="cost">
		{#if analysis.hasUpgrades}
			<thead><tr><th scope="col"><span class="hidden-label">Material</span></th><th scope="col">First</th><th scope="col">Later</th><th scope="col">All</th></tr></thead>
		{/if}
		<tbody>
			{#each settings.data.materials as material, position (material.name)}
				<tr class={{ cost__none: !total[position] }}>
					<th scope="row"><i style:background={material.color}></i>{material.addName}</th>
					{#if analysis.hasUpgrades}<td>{numberText(cost.first[position])}</td><td>{numberText(cost.upgrades[position])}</td>{/if}
					<td class="cost__total">{numberText(total[position])}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="mute">For {count(cost.blocks, 'block')}.{#if fittings}{' '}Also make or find: {fittings}. Their recipes are not in here.{/if}</p>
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
