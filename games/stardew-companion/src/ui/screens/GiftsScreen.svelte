<script lang="ts">
	import { birthdayGifts, isEasy, MEET_LATER } from '../../core/gifts.ts';
	import type { Birthday, Gift } from '../../core/gifts.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { view } from '../../state/view.svelte.ts';
	import GiftLine from '../gifts/GiftLine.svelte';
	import VillagerRow from '../parts/VillagerRow.svelte';

	const MAX_NAMES = 3;
	const season = $derived(store.season);
	const birthdays = $derived(birthdayGifts(season, store.plan));

	/** The easiest one, and a second one when that is easy too. */
	const shownOf = ({ loved }: Birthday): Gift[] => [...loved.slice(0, 1), ...loved.slice(1, 2).filter(isEasy)];

	function othersOf(birthday: Birthday): string {
		const others = birthday.loved.slice(shownOf(birthday).length);
		const more = others.length - MAX_NAMES;
		return others.slice(0, MAX_NAMES).map(({ item }) => item.name).join(', ') + (more > 0 ? ` and ${more} more` : '');
	}
</script>

<div class="stack">
	<header class="panel panel--padded head">
		<h1>Who gets which gift?</h1>
		<p class="soft">The birthdays of {season}, with a gift they love. The easiest one to get comes first. On a birthday, a gift counts 8 times.</p>
	</header>
	<ul class="grid birthdays">
		{#each birthdays as birthday (birthday.villager.id)}
			{const { villager, day, liked } = $derived(birthday)}
			{const others = $derived(othersOf(birthday))}
			<li class="panel">
				<VillagerRow {villager} {day}>
					{#if MEET_LATER[villager.id]}<span><span class="tag tag--special">{MEET_LATER[villager.id]}</span></span>{/if}
					{#each shownOf(birthday) as gift (gift.item.id)}<GiftLine {gift} />{/each}
					{#if liked}<GiftLine gift={liked} isLiked />{/if}
					{#if others}<span class="soft small">Also loves {others}</span>{/if}
				</VillagerRow>
			</li>
		{/each}
	</ul>
	<p><a class="button button--plain" href={link('villagers')} onclick={() => (view.villagerQuery = '')}>Look up another villager</a></p>
</div>

<style>
	.head {
		display: grid;
		gap: 0.4rem;
	}

	.birthdays {
		gap: 0.6rem;
	}

	.birthdays :global(.villager-row) {
		align-items: start;
	}

	.birthdays :global(.villager-row__day) {
		padding-top: 0.75rem;
	}

	.birthdays :global(.villager-row__text) {
		gap: 0.45rem;
	}
</style>
