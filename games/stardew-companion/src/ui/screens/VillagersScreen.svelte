<script lang="ts">
	import { getItems, villagers } from '../../core/data.ts';
	import type { Villager } from '../../core/types.ts';
	import { hasWords } from '../../core/words.ts';
	import { wordsOn } from '../../state/view.svelte.ts';
	import LookEverywhere from '../parts/LookEverywhere.svelte';
	import PageHead from '../parts/PageHead.svelte';
	import VillagerRow from '../parts/VillagerRow.svelte';

	const words = $derived(wordsOn('villagers'));
	/** The loved gifts that you search for. Empty when the words are the name of the villager. */
	const giftsFound = ({ name, loves }: Villager): string[] =>
		words && !hasWords(words, name) ? getItems(loves).map((item) => item.name).filter((gift) => hasWords(words, gift)) : [];
	const found = $derived(villagers.filter((villager) => hasWords(words, villager.name) || giftsFound(villager).length > 0));
</script>

<div class="stack">
	<PageHead title="Villagers" />
	<ul class="grid cards">
		{#each found as villager (villager.id)}<li class="card panel"><VillagerRow {villager} {words} lovedFirst={giftsFound(villager)} /></li>{/each}
	</ul>
	<LookEverywhere {words} isEmpty={found.length === 0} />
</div>
