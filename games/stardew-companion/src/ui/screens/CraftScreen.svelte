<script lang="ts">
	import { buildingGroups } from '../../core/buildings.ts';
	import { craftGroups } from '../../core/crafting.ts';
	import { itemById } from '../../core/data.ts';
	import type { ItemCount } from '../../core/types.ts';
	import { hasWords } from '../../core/words.ts';
	import { move } from '../../motion/transitions.ts';
	import { cue } from '../../sound/cues.ts';
	import { view, wordsOn } from '../../state/view.svelte.ts';
	import type { CraftPart } from '../../state/view.svelte.ts';
	import RecipeRow from '../craft/RecipeRow.svelte';
	import BuildingRow from '../parts/BuildingRow.svelte';
	import Fold from '../parts/Fold.svelte';
	import LookEverywhere from '../parts/LookEverywhere.svelte';
	import RowList from '../parts/RowList.svelte';
	import Segments from '../parts/Segments.svelte';

	const PARTS: { value: CraftPart; label: string }[] = [
		{ value: 'buildings', label: 'Buildings' },
		{ value: 'recipes', label: 'Crafting' },
	];
	const NOTES: Record<string, string> = {
		animals: 'You start with the small one. Each bigger one takes the place of the one before it.',
		house: 'Robin makes your house bigger, one step after the other.',
		wizard: 'He builds for you after the quest Goblin Problem.',
	};
	/** Buildings first. Of the recipes, only the first group is open, because the list is long. */
	const [firstRecipes] = craftGroups;

	const words = $derived(wordsOn('craft'));
	/** "Wood" finds everything that takes wood. */
	const isFound = (name: string, materials: ItemCount[] = []) => hasWords(words, name, ...materials.map(({ item }) => itemById.get(item)!.name));

	/** A search looks in both parts. */
	const homes = $derived(
		words || view.craftPart === 'buildings'
			? buildingGroups.map((group) => ({ ...group, buildings: group.buildings.filter(({ name, materials }) => isFound(name, materials)) })).filter((group) => group.buildings.length > 0)
			: [],
	);
	const recipes = $derived(
		words || view.craftPart === 'recipes'
			? craftGroups.map((group) => ({ ...group, recipes: group.recipes.filter(({ name, ingredients }) => isFound(name, ingredients)) })).filter((group) => group.recipes.length > 0)
			: [],
	);

	function pick(part: CraftPart) {
		cue.toggle(true);
		move('glide', () => (view.craftPart = part));
	}
</script>

<div class="stack">
	{#if words}
		<h1 class="visually-hidden">Craft and build</h1>
	{:else}
		<section class="panel panel--padded head">
			<h1>What does it take?</h1>
			<Segments legend="What do you want to make?" options={PARTS} value={view.craftPart} onpick={pick} />
		</section>
	{/if}

	{#each homes as { id, title, buildings } (id)}
		<Fold id="build-{id}" {title} count={buildings.length} isFound={words !== ''}>
			{#if NOTES[id] && !words}<p class="fold__note soft">{NOTES[id]}</p>{/if}
			<RowList entries={buildings} key={(building) => building.id} isWide>
				{#snippet row(building)}<BuildingRow {building} {words} />{/snippet}
			</RowList>
		</Fold>
	{/each}

	{#each recipes as { id, title, recipes: made } (id)}
		<Fold id="craft-{id}" {title} count={made.length} isOpen={id === firstRecipes.id} isFound={words !== ''}>
			<RowList entries={made} key={(item) => item.id} isWide>
				{#snippet row(item)}<RecipeRow {item} {words} />{/snippet}
			</RowList>
		</Fold>
	{/each}

	<LookEverywhere {words} isEmpty={homes.length === 0 && recipes.length === 0} />
</div>

<style>
	.head {
		display: grid;
		gap: 0.6rem;
	}
</style>
