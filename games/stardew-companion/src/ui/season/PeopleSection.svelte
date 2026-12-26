<script lang="ts">
	import { giftsIn } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import RowList from '../parts/RowList.svelte';
	import VillagerRow from '../parts/VillagerRow.svelte';

	const MAX_NAMES = 4;
	const season = $derived(store.season);
	const birthdays = $derived(giftsIn(season));

	function namesOf(gifts: Item[]): string {
		const more = gifts.length - MAX_NAMES;
		return gifts.slice(0, MAX_NAMES).map((item) => item.name).join(', ') + (more > 0 ? ` +${more}` : '');
	}
</script>

<p class="soft">Birthdays in {season}, with the gifts they love. Tap a villager for all their gifts.</p>
<RowList entries={birthdays} key={({ villager }) => villager.id}>
	{#snippet row({ villager, day, now, anytime })}
		<VillagerRow {villager} {day}>
			{#if now.length > 0}<span class="gift"><span class="tag tag--need gift__when">{season}</span> {namesOf(now)}</span>{/if}
			{#if anytime.length > 0}<span class="gift soft">{#if now.length > 0}<span class="tag gift__when">Other</span> {/if}{namesOf(anytime)}</span>{/if}
			{#if now.length + anytime.length === 0}<span class="gift soft">Nothing they love is in season.</span>{/if}
		</VillagerRow>
	{/snippet}
</RowList>

<style>
	.gift {
		font-size: 0.875rem;
		line-height: 1.6;
	}

	.gift__when {
		text-transform: capitalize;
	}
</style>
