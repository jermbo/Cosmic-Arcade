<script lang="ts">
	import { villagers } from '../../core/data.ts';
	import { simplify } from '../../core/search.ts';
	import { view } from '../../state/view.svelte.ts';
	import VillagerRow from '../parts/VillagerRow.svelte';

	const found = $derived(villagers.filter((villager) => simplify(villager.name).includes(simplify(view.villagerQuery))));
</script>

<h1 class="visually-hidden">Villagers</h1>
{#if found.length > 0}
	<ul class="villagers grid">
		{#each found as villager (villager.id)}<li class="panel"><VillagerRow {villager} /></li>{/each}
	</ul>
{:else}
	<p class="panel panel--padded">No villager has “{view.villagerQuery.trim()}” in their name.</p>
{/if}

<style>
	.villagers {
		gap: 0.6rem;
	}
</style>
