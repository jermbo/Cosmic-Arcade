<script lang="ts">
	import { animals, goldPerDay, produceOf } from '../../core/animals.ts';
	import { homeOf } from '../../core/buildings.ts';
	import type { Produce } from '../../core/animals.ts';
	import type { Animal } from '../../core/types.ts';
	import { hasWords } from '../../core/words.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { wordsOn } from '../../state/view.svelte.ts';
	import { costText, givesText } from '../animal-text.ts';
	import AnimalPicture from '../parts/AnimalPicture.svelte';
	import BuildingPicture from '../parts/BuildingPicture.svelte';
	import Fold from '../parts/Fold.svelte';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import LookEverywhere from '../parts/LookEverywhere.svelte';
	import PictureRow from '../parts/PictureRow.svelte';
	import RowList from '../parts/RowList.svelte';
	import { goldText } from '../season/plan-text.ts';

	const words = $derived(wordsOn('animals'));
	const skills = $derived(store.plan.skills);

	/** The words can be an animal, its building, what it gives, or what you make from that. */
	function isFound(animal: Animal): boolean {
		const goods = produceOf(animal, skills).flatMap(({ item, best }) => [item.name, best?.item.name ?? '']);
		return hasWords(words, animal.name, animal.building, ...goods);
	}

	/** What Marnie sells comes first, the cheapest at the top. */
	const byPrice = (a: Animal, b: Animal) => (a.price ?? Infinity) - (b.price ?? Infinity) || a.name.localeCompare(b.name);

	type Line = Produce & { names: string };

	/** An Egg and a Brown Egg are worth the same, so they are one line. */
	function linesOf(animal: Animal): Line[] {
		const lines: Line[] = [];
		for (const thing of produceOf(animal, skills)) {
			const same = lines.find(({ gold, best, isForFriends }) => gold === thing.gold && best?.each === thing.best?.each && isForFriends === thing.isForFriends);
			if (same) same.names += ` or ${thing.item.name}`;
			else lines.push({ ...thing, names: thing.item.name });
		}
		return lines;
	}

	const homes = $derived(
		['Coop', 'Barn']
			.map((home) => ({ home, animals: animals.filter((animal) => animal.building.endsWith(home) && isFound(animal)).sort(byPrice) }))
			.filter((group) => group.animals.length > 0),
	);
</script>

<div class="stack">
	{#if words}
		<h1 class="visually-hidden">Animals</h1>
	{:else}
		<header class="panel panel--padded head">
			<h1>What do animals give?</h1>
			<p class="soft">What each one costs, what it gives, and what you can make from it. The gold for a day counts the best thing you can make.</p>
		</header>
	{/if}

	<div class={['homes', homes.length > 1 && 'homes--two']}>
		{#each homes as { home, animals: living } (home)}
			<Fold id="home-{home}" title="In a {home}" count={living.length} isFound={words !== ''}>
				<RowList entries={living} key={(animal) => animal.id}>
					{#snippet row(animal)}
						<PictureRow href={link('animal', animal.id)} name={animal.name} {words}>
							{#snippet picture()}<AnimalPicture {animal} />{/snippet}
							<span class="animal__line small">
								<span>{costText(animal)}</span>
								<strong class="animal__gold">{goldText(goldPerDay(animal, skills))} a day</strong>
							</span>
							<span class="animal__home soft small"><BuildingPicture building={homeOf(animal)} size="1.25rem" />{animal.building}. Gives {givesText(animal).toLowerCase()}.</span>
							{#each linesOf(animal) as { item, names, gold, best, isForFriends } (item.id)}
								<span class="animal__thing small">
									<ItemPicture {item} size="1.25rem" />
									<span>{names} {goldText(gold)}{#if best}{' '}<span aria-hidden="true">→</span><span class="visually-hidden">or</span> {best.item.name} {goldText(best.each)}{/if}{#if isForFriends}{' '}<span class="soft">when it likes you</span>{/if}</span>
								</span>
							{/each}
						</PictureRow>
					{/snippet}
				</RowList>
			</Fold>
		{/each}
	</div>

	<LookEverywhere {words} isEmpty={homes.length === 0} />
	{#if !words}<p><a class="button button--plain" href={link('craft')}>See what a Coop or a Barn takes</a></p>{/if}
</div>

<style>
	.head {
		display: grid;
		gap: 0.4rem;
	}

	.homes {
		display: grid;
		gap: var(--gap);
		align-items: start;
	}

	.homes :global(.picture-row) {
		align-items: start;
	}

	.homes :global(.picture-row__text) {
		flex: 1;
		gap: 0.3rem;
	}

	.animal__line {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0 0.75rem;
	}

	.animal__gold {
		color: var(--green);
		font-variant-numeric: tabular-nums;
	}

	.animal__home,
	.animal__thing {
		display: grid;
		grid-template-columns: 1.25rem minmax(0, 1fr);
		gap: 0.4rem;
		line-height: 1.4;
	}

	/* One column for each building. They are about as long as each other. */
	@container page (width > 44rem) {
		.homes--two {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
