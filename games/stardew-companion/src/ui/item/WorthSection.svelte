<script lang="ts">
	import { honeyFrom } from '../../core/goods.ts';
	import type { Way } from '../../core/goods.ts';
	import { itemById } from '../../core/data.ts';
	import type { Item } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import RowList from '../parts/RowList.svelte';
	import { goldText } from '../season/plan-text.ts';
	import SkillChips from './SkillChips.svelte';

	/** Each way to sell a plant, the most gold first. */
	let { plant, ways }: { plant: Item; ways: Way[] } = $props();

	const most = $derived(ways[0].each);
	const honey = $derived(honeyFrom(plant, store.plan));
	const machineOf = ({ machine, machineTime }: Item) => [machine && itemById.get(machine)?.name, machineTime].filter(Boolean).join(', ');
</script>

<section class="panel worth">
	<div class="worth__head">
		<h2>What one is worth</h2>
		<SkillChips />
	</div>
	<RowList entries={ways} key={(way) => way.item.id}>
		{#snippet row(way)}
			{const isPlant = $derived(way.item === plant)}
			<svelte:element this={isPlant ? 'div' : 'a'} class="way" href={isPlant ? undefined : link('item', way.item.id)}>
				<span data-part="picture"><ItemPicture item={way.item} /></span>
				<span class="way__text">
					<span class="way__name" data-part="name">{isPlant ? 'Sell it as it is' : way.item.name}</span>
					{#if !isPlant}<span class="soft small">{machineOf(way.item)}</span>{/if}
					{#if way.needs > 1}<span class="soft small">{way.needs} make one for {goldText(way.gold)}</span>{/if}
				</span>
				<span class="way__gold">
					<strong>{goldText(Math.floor(way.each))}</strong>
					{#if way.each === most && ways.length > 1}<span class="tag tag--done">Most gold</span>{/if}
				</span>
				<span class="way__bar" style:--part={way.each / most}></span>
			</svelte:element>
		{/snippet}
	</RowList>
	<div class="worth__foot small">
		{#if honey}<p><strong>Next to a Bee House:</strong> <a href={link('item', honey.item.id)}>{honey.item.name}</a> sells for {goldText(honey.gold)}. You keep the flower.</p>{/if}
		<p class="soft">For normal quality. {plant.bonus === 'tiller' ? 'Tiller: 10% more for crops. ' : ''}Artisan: 40% more for artisan goods.</p>
	</div>
</section>

<style>
	.worth__head {
		display: grid;
		gap: 0.5rem;
		padding: 0.9rem 1rem 0.8rem;
		border-bottom: 2px solid var(--line);
	}

	/* The section is the panel, so the list in it needs no frame. */
	.worth :global(.row-list) {
		margin: 0;
		box-shadow: none;
	}

	.worth__foot {
		display: grid;
		gap: 0.4rem;
		padding: 0.7rem 1rem 0.9rem;
		border-top: 2px solid var(--line);
	}

	.way {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.35rem 0.75rem;
		padding: 0.6rem 1rem 0.7rem;
		color: inherit;
		text-decoration: none;
	}

	.way__text {
		display: grid;
		gap: 0.1rem;
	}

	.way__name {
		justify-self: start;
		font-weight: 700;
	}

	.way__gold {
		display: grid;
		justify-items: end;
		gap: 0.15rem;
		font-size: 1.125rem;
		font-variant-numeric: tabular-nums;
	}

	/* How it compares with the best one. */
	.way__bar {
		grid-column: 1 / -1;
		height: 0.4rem;
		background: linear-gradient(var(--green) 0 0) 0 / calc(var(--part) * 100%) 100% no-repeat var(--slot);
	}

	@media (prefers-reduced-motion: no-preference) {
		.way__bar { transition: background-size 220ms var(--land); }
	}
</style>
