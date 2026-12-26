<script lang="ts">
	import { backAfter, isRodFish, skyFor, yearOf } from '../../core/seasons.ts';
	import type { Item } from '../../core/types.ts';
	import { store } from '../../state/save.svelte.ts';
	import PixelIcon from '../parts/PixelIcon.svelte';

	/** The year of an item: when it is there, and what is special. The season of your calendar comes first, in words. */
	let { item }: { item: Item } = $props();

	const year = $derived(yearOf(item));
	const here = $derived(year.find(({ season }) => season === store.season)!);
	const others = $derived(year.filter(({ special, season }) => special && season !== store.season));
	const sky = $derived(isRodFish(item) ? skyFor(item) : null);
	const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

	const answer = $derived.by(() => {
		if (here.special) return `${lowerFirst(here.special)}.`;
		if (!here.isIn) return `out of season until ${backAfter(item, store.season)}.`;
		if (sky === 'rain') return 'in season, but only when it rains.';
		if (sky === 'sun') return 'in season, but only when the sun shines.';
		return 'in season.';
	});
</script>

<section class="panel panel--padded year" aria-label="Seasons">
	<p class="year__answer"><strong class="year__season">{store.season}</strong>: {answer}</p>
	<ol class="year__parts">
		{#each year as { season, isIn, special } (season)}
			<li class="year__part" class:year__part--in={isIn && !special} class:year__part--special={special} class:year__part--here={season === store.season} style:--tone="var(--{season})">
				<PixelIcon name={season} size={24} />
				<span class="year__season">{season}</span>
				<span class="year__mark" aria-hidden="true">{special ? '!' : isIn ? '✓' : '–'}</span>
				<span class="visually-hidden">{special ? 'with a condition' : isIn ? 'yes' : 'no'}</span>
			</li>
		{/each}
	</ol>
	{#each others as { season, special } (season)}<p class="soft small"><span class="year__season">{season}</span>: {lowerFirst(special!)}.</p>{/each}
</section>

<style>
	.year {
		display: grid;
		gap: 0.6rem;
	}

	.year__answer {
		font-size: 1.0625rem;
	}

	.year__season {
		text-transform: capitalize;
	}

	.year__parts {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.4rem;
	}

	.year__part {
		display: grid;
		justify-items: center;
		gap: 0.1rem;
		padding: 0.4rem 0 0.3rem;
		background: var(--panel-low);
		color: var(--ink-soft);
		font-size: 0.8125rem;
		font-weight: 600;
	}

	.year__part--in {
		background: color-mix(in srgb, var(--tone) 38%, var(--panel));
		color: var(--ink);
	}

	/* Half a season: there is a condition. */
	.year__part--special {
		background: linear-gradient(135deg, color-mix(in srgb, var(--tone) 38%, var(--panel)) 50%, var(--panel-low) 50%);
		color: var(--ink);
	}

	.year__part--here {
		box-shadow: inset 0 0 0 2px var(--stroke);
	}

	.year__mark {
		font-size: 1rem;
		font-weight: 800;
		line-height: 1.1;
	}
</style>
