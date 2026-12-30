<script lang="ts">
	import { villagers } from '../../core/data.ts';
	import { simplify } from '../../core/search.ts';
	import { view } from '../../state/view.svelte.ts';
	import PageHead from '../parts/PageHead.svelte';
	import VillagerRow from '../parts/VillagerRow.svelte';

	const found = $derived(villagers.filter((villager) => simplify(villager.name).includes(simplify(view.shownVillagerQuery))));
</script>

<div class="stack">
	<PageHead title="Villagers" />
	{#if found.length > 0}
		<ul class="villagers grid">
			{#each found as villager (villager.id)}<li class="villagers__card panel"><VillagerRow {villager} words={view.shownVillagerQuery} /></li>{/each}
		</ul>
	{:else}
		<p class="panel panel--padded">No villager has “{view.shownVillagerQuery.trim()}” in their name.</p>
	{/if}
</div>

<style>
	.villagers {
		gap: 0.6rem;
	}
</style>
