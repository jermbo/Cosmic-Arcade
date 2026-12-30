<script lang="ts">
	import type { Item } from '../../core/types.ts';
	import ItemRow from '../parts/ItemRow.svelte';
	import Materials from './Materials.svelte';
	import { recipeText } from './recipe-text.ts';

	/** A thing that you craft by hand: what it takes, and how you learn it. */
	let { item, words }: { item: Item; words?: string } = $props();
	const makes = $derived(item.yields && item.yields > 1 ? `Makes ${item.yields}. ` : '');
</script>

<ItemRow {item} {words}>
	<Materials materials={item.ingredients} note={item.ingredientsNote} />
	<span class="soft small">{makes}{item.recipe ? recipeText(item.recipe) : ''}</span>
</ItemRow>
