<script lang="ts">
	import type { Snippet } from 'svelte';
	import { getItems } from '../../core/data.ts';
	import type { Villager } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import Avatar from './Avatar.svelte';
	import Matched from './Matched.svelte';
	import PixelIcon from './PixelIcon.svelte';

	/** `day` puts the day of the month in front, for the calendar. `lovedFirst` are the gifts to name first. `children` take the place of the loved gifts. */
	let { villager, day, words, lovedFirst = [], children }: { villager: Villager; day?: number; words?: string; lovedFirst?: string[]; children?: Snippet } = $props();
	const loved = $derived([...new Set([...lovedFirst, ...getItems(villager.loves).map((item) => item.name)])].join(', '));
</script>

<a class="villager-row" href={link('villager', villager.id)}>
	{#if day}<span class="villager-row__day">{day}</span>{/if}
	<span data-part="picture"><Avatar {villager} size="2.75rem" /></span>
	<span class="villager-row__text">
		<span class="villager-row__name">
			<span data-part="name"><Matched name={villager.name} {words} /></span>
			{#if !day && villager.birthday}
				<span class="tag villager-row__birthday"><PixelIcon name={villager.birthday.season} size={14} />{villager.birthday.season} {villager.birthday.day}</span>
			{/if}
		</span>
		{#if children}{@render children()}{:else}<span class="villager-row__loves"><span class="visually-hidden">Loves</span><span class="villager-row__heart" aria-hidden="true">♥</span> <Matched name={loved} words={lovedFirst[0]} /></span>{/if}
	</span>
</a>

<style>
	.villager-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.5rem;
		padding: 0.55rem 0.75rem;
		color: inherit;
		text-decoration: none;
	}

	.villager-row__day {
		flex: none;
		width: 1.75rem;
		font: 700 1.25rem/1 var(--font-body);
		text-align: center;
	}

	.villager-row__text {
		display: grid;
		gap: 0.15rem;
		min-width: 0;
	}

	.villager-row__name {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.5rem;
		font-weight: 700;
	}

	.villager-row__birthday {
		text-transform: capitalize;
	}

	.villager-row__loves {
		color: var(--ink-soft);
		font-size: 0.875rem;
		line-height: 1.35;
		/* Penny loves every book. The full list is on the villager's own screen. */
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}

	.villager-row__heart {
		color: var(--heart);
	}
</style>
