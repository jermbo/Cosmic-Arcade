<script lang="ts">
	import { bestBuy, compareSpeeds } from '../../core/speed-gro.ts';
	import type { Speed } from '../../core/speed-gro.ts';
	import type { Item, Skill } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import { store } from '../../state/save.svelte.ts';
	import Fold from '../parts/Fold.svelte';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import RowList from '../parts/RowList.svelte';
	import DayPicker from '../season/DayPicker.svelte';
	import { goldText } from '../season/plan-text.ts';
	import GrowingLine from './GrowingLine.svelte';
	import SkillChips from './SkillChips.svelte';
	import { harvestsText, moreText, priceText, verdictText } from './speed-text.ts';
	import { skillNote } from './worth-text.ts';

	/** How fast a crop grows with each Speed-Gro, and if that pays for it. */
	let { crop, seed }: { crop: Item; seed: Item } = $props();

	const plan = $derived(store.plan);
	const comparison = $derived(compareSpeeds(crop, seed, plan, store.season));
	const best = $derived(comparison && bestBuy(comparison));
	const skills: Skill[] = $derived([...(comparison?.season && crop.bonuses?.includes('tiller') ? (['tiller'] as const) : []), 'agriculturist']);
	const isPlantedAgain = $derived(!crop.harvest?.regrowDays);
</script>

{#snippet gold(speed: Speed)}
	{#if speed.harvests.length === 0 && speed.more === 0}
		<!-- Not ready in time, so there is no gold to compare. -->
	{:else if speed.speedGro}
		<strong class={['speed__more', speed.more > 0 && 'speed__more--up']}>{moreText(speed)}</strong>
		{#if speed === best}<span class="tag tag--done">Best buy</span>{:else if !speed.sale && speed.harvests.length > 0}<span class="soft small">before crafting</span>{/if}
	{:else}
		<strong>{goldText(Math.round(speed.gold))}</strong>
	{/if}
{/snippet}

{#if comparison}
	{const { season, lastDay, speeds } = $derived(comparison)}
	<Fold id="speed-gro" title="With Speed-Gro">
		<div class="fold__note speed__facts">
			{#if season}<DayPicker label="Planted on" {season} day={plan.day} onday={(day) => store.setPlan({ ...plan, day })} />{/if}
			<SkillChips {skills} />
			{#if season}<p class="speed__verdict" aria-live="polite">{verdictText(comparison)}</p>{/if}
		</div>
		<RowList entries={speeds} key={({ speedGro }) => speedGro?.id ?? 'none'}>
			{#snippet row(speed)}
				{const { speedGro } = $derived(speed)}
				<svelte:element this={speedGro ? 'a' : 'div'} class="speed" href={speedGro && link('item', speedGro.id)}>
					<span data-part={speedGro && 'picture'}><ItemPicture item={speedGro ?? seed} /></span>
					<span class="speed__text">
						<span class="speed__name" data-part={speedGro && 'name'}>{speedGro?.name ?? 'No Speed-Gro'}</span>
						<span class="soft small">{harvestsText(speed, season !== null)}</span>
						{#if speedGro}<span class="soft small">{priceText(speed)}</span>{/if}
					</span>
					{#if season}
						<span class="speed__gold">{@render gold(speed)}</span>
						<span class="speed__line"><GrowingLine from={plan.day} {lastDay} harvests={speed.harvests} /></span>
					{/if}
				</svelte:element>
			{/snippet}
		</RowList>
		<div class="speed__foot soft small">
			{#if season}
				<p>For one plant, sold as it is, after the cost of the seeds and the Speed-Gro.{isPlantedAgain ? ' You plant it again after each harvest. The Speed-Gro stays in the soil.' : ' Speed-Gro only makes the first harvest faster.'}{seed.sale ? '' : ' The seed has no fixed price, so it is not counted.'}</p>
			{/if}
			{#if crop.growth?.irrigatedDays}<p>These are the days for a plant away from water.</p>{/if}
			<p>{skillNote(skills)} In the game you have Agriculturist or Artisan, not both.</p>
		</div>
	</Fold>
{/if}

<style>
	.speed__facts {
		display: grid;
		gap: 0.7rem;
	}

	.speed__verdict {
		font-weight: 700;
	}

	.speed {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.45rem 0.75rem;
		padding: 0.6rem 1rem 0.8rem;
		color: inherit;
		text-decoration: none;
	}

	.speed__text {
		display: grid;
		gap: 0.1rem;
	}

	.speed__name {
		justify-self: start;
		font-weight: 700;
	}

	.speed__gold {
		display: grid;
		justify-items: end;
		gap: 0.15rem;
		font-size: 1.125rem;
		font-variant-numeric: tabular-nums;
	}

	.speed__more--up {
		color: var(--green);
	}

	.speed__line {
		grid-column: 1 / -1;
	}

	.speed__foot {
		display: grid;
		gap: 0.4rem;
		padding: 0.7rem 1rem 0.9rem;
		border-top: 2px solid var(--line);
	}
</style>
