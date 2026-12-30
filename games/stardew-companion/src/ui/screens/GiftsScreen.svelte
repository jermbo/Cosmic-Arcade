<script lang="ts">
	import { birthdayGifts, isEasy, MEET_LATER } from '../../core/gifts.ts';
	import type { Birthday, Gift } from '../../core/gifts.ts';
	import { hasWords } from '../../core/words.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import { wordsOn } from '../../state/view.svelte.ts';
	import GiftLine from '../gifts/GiftLine.svelte';
	import LookEverywhere from '../parts/LookEverywhere.svelte';
	import VillagerRow from '../parts/VillagerRow.svelte';

	const MAX_NAMES = 3;
	const season = $derived(store.season);
	const words = $derived(wordsOn('gifts'));
	const birthdays = $derived(birthdayGifts(season, store.plan).filter((birthday) => isPerson(birthday) || giftsFound(birthday).length > 0));

	const isPerson = ({ villager }: Birthday) => hasWords(words, villager.name);
	const giftsFound = ({ loved, liked }: Birthday): Gift[] => [...loved, ...(liked ? [liked] : [])].filter(({ item }) => hasWords(words, item.name));

	/** The easiest one, and a second one when that is easy too. When you search for a gift, that gift. */
	function shownOf(birthday: Birthday): Gift[] {
		const { loved } = birthday;
		if (!isPerson(birthday)) return giftsFound(birthday).filter((gift) => loved.includes(gift)).slice(0, MAX_NAMES);
		return [...loved.slice(0, 1), ...loved.slice(1, 2).filter(isEasy)];
	}

	function othersOf(birthday: Birthday): string {
		const shown = shownOf(birthday);
		const others = birthday.loved.filter((gift) => !shown.includes(gift));
		const more = others.length - MAX_NAMES;
		return others.slice(0, MAX_NAMES).map(({ item }) => item.name).join(', ') + (more > 0 ? ` and ${more} more` : '');
	}
</script>

<div class="stack">
	{#if words}
		<h1 class="visually-hidden">Who gets which gift?</h1>
	{:else}
		<header class="panel panel--padded head">
			<h1>Who gets which gift?</h1>
			<p class="soft">The birthdays of {season}, with a gift they love. The easiest one to get comes first. On a birthday, a gift counts 8 times.</p>
		</header>
	{/if}
	<ul class="grid cards birthdays">
		{#each birthdays as birthday (birthday.villager.id)}
			{const { villager, day, liked } = $derived(birthday)}
			{const others = $derived(othersOf(birthday))}
			<li class="card panel">
				<VillagerRow {villager} {day} {words}>
					{#if MEET_LATER[villager.id]}<span><span class="tag tag--special">{MEET_LATER[villager.id]}</span></span>{/if}
					{#each shownOf(birthday) as gift (gift.item.id)}<GiftLine {gift} />{/each}
					{#if liked}<GiftLine gift={liked} isLiked />{/if}
					{#if others}<span class="soft small">Also loves {others}</span>{/if}
				</VillagerRow>
			</li>
		{/each}
	</ul>
	<LookEverywhere {words} isEmpty={birthdays.length === 0} />
	{#if !words}<p><a class="button button--plain" href={link('villagers')}>Look up another villager</a></p>{/if}
</div>

<style>
	.head {
		display: grid;
		gap: 0.4rem;
	}

	/* Wide cards: a gift and how you get it fit on their lines. */
	.birthdays {
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 25rem), 1fr));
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
