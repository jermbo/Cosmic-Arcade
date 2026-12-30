<script lang="ts">
	import { itemById } from '../../core/data.ts';
	import { honeyFrom, roeFrom } from '../../core/goods.ts';
	import type { Way } from '../../core/goods.ts';
	import { skillsFor } from '../../core/skills.ts';
	import type { Item } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import RowList from '../parts/RowList.svelte';
	import { goldText } from '../season/plan-text.ts';
	import SkillChips from './SkillChips.svelte';
	import { amountText, skillNote } from './worth-text.ts';

	/** Each way to sell a thing, the most gold first. */
	let { thing, ways }: { thing: Item; ways: Way[] } = $props();

	const most = $derived(ways[0].each);
	const hasChoice = $derived(ways.length > 1);
	/** The player keeps the flower and the fish, so these are not in the list. */
	const honey = $derived(honeyFrom(thing, store.plan.skills));
	const pond = $derived(roeFrom(thing, store.plan.skills));
	const skills = $derived(skillsFor([...ways, ...(honey ? [honey] : []), ...(pond ? [pond.aged] : [])].map((way) => way.item)));
	const machineOf = ({ machine, machineTime }: Item) => [machine && itemById.get(machine)?.name, machineTime].filter(Boolean).join(', ');
</script>

{#snippet price(way: Way)}<a href={link('item', way.item.id)}>{way.item.name}</a>{/snippet}

<section class="panel worth">
	<div class="worth__head">
		<h2>What one is worth</h2>
		<SkillChips {skills} />
	</div>
	<RowList entries={ways} key={(way) => way.item.id}>
		{#snippet row(way)}
			{const isItself = $derived(way.item === thing)}
			{const amount = $derived(amountText(way))}
			<svelte:element this={isItself ? 'div' : 'a'} class="way" href={isItself ? undefined : link('item', way.item.id)}>
				<span data-part={isItself ? undefined : 'picture'}><ItemPicture item={way.item} /></span>
				<span class="way__text">
					<span class="way__name" data-part={isItself ? undefined : 'name'}>{isItself ? 'Sell it as it is' : way.item.name}</span>
					{#if !isItself}<span class="soft small">{machineOf(way.item)}</span>{/if}
					{#if amount}<span class="soft small">{amount}</span>{/if}
				</span>
				<span class="way__gold">
					<strong>{goldText(Math.floor(way.each))}</strong>
					{#if way.each === most && hasChoice}<span class="tag tag--done">Most gold</span>{/if}
				</span>
				{#if hasChoice}<span class="way__bar" style:--part={way.each / most}></span>{/if}
			</svelte:element>
		{/snippet}
	</RowList>
	<div class="worth__foot small">
		{#if honey}<p><strong>Next to a Bee House:</strong> {@render price(honey)} sells for {goldText(honey.gold)}. You keep the flower.</p>{/if}
		{#if pond}<p><strong>In a Fish Pond:</strong> {@render price(pond.roe)} sells for {goldText(pond.roe.gold)}, and {@render price(pond.aged)} from it for {goldText(pond.aged.gold)}. You keep the fish.</p>{/if}
		<p class="soft">For normal quality. {skillNote(skills)}</p>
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
