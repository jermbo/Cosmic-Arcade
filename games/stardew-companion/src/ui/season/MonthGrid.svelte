<script lang="ts">
	import { birthdaysIn, festivalsIn } from '../../core/data.ts';
	import type { Festival } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import Avatar from '../parts/Avatar.svelte';
	import PixelIcon from '../parts/PixelIcon.svelte';
	import Month from './Month.svelte';

	/** The whole season at a glance. A face opens the villager, and a flag goes to its festival. */
	let { onfestival }: { onfestival: (festival: Festival) => void } = $props();

	const season = $derived(store.season);
	const birthdays = $derived(birthdaysIn(season));
	const festivals = $derived(festivalsIn(season));
	const festivalOn = (day: number) => festivals.find((festival) => day >= festival.from && day <= festival.to);
	const bornOn = (day: number) => birthdays.find((birthday) => birthday.day === day)?.villager;
</script>

<Month {season} label="{season} by day">
	{#snippet cell(day)}
		{const festival = $derived(festivalOn(day))}
		{const villager = $derived(bornOn(day))}
		{#snippet flag()}{#if festival}<PixelIcon name="flag" size={20} /><span class="visually-hidden">{festival.name}</span>{/if}{/snippet}
		{#if villager}
			<a class="month__day month__day--full" href={link('villager', villager.id)}>
				<span class="month__number">{day}</span>
				{@render flag()}
				<span data-part="picture"><Avatar {villager} size="1.6rem" /></span><span class="visually-hidden">{villager.name}'s birthday</span>
			</a>
		{:else if festival}
			<button class="month__day month__day--full" type="button" onclick={() => onfestival(festival)}>
				<span class="month__number">{day}</span>
				{@render flag()}
			</button>
		{:else}
			<span class="month__day"><span class="month__number">{day}</span></span>
		{/if}
	{/snippet}
</Month>
