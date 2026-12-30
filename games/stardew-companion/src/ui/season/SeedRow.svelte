<script lang="ts">
	import { MAX_SEEDS, mostOf } from '../../core/plan.ts';
	import type { Offer } from '../../core/plan.ts';
	import type { ItemId, Season } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import NumberField from '../parts/NumberField.svelte';
	import { offerText } from './plan-text.ts';
	import SpeedPicker from './SpeedPicker.svelte';

	/** A seed on sale, and how many you take. The + stays in one place, so you can tap it again and again. */
	type Props = { offer: Offer; season: Season; left: number; oncount: (count: number) => void; onspeed: (speedGro: ItemId | null) => void };
	let { offer, season, left, oncount, onspeed }: Props = $props();
	const { crop, count } = $derived(offer);
	const isTooLateWithout = $derived(offer.choices[0].days.length === 0);
	const most = $derived(mostOf(offer, left));
</script>

<div class={['seed', count > 0 && 'seed--picked']}>
	<a class="seed__item" href={link('item', offer.item.id)}>
		<span class="seed__slot" data-part="picture"><ItemPicture item={crop} /></span>
		<span class="seed__text">
			<span class="seed__name" data-part="name">{crop.name}</span>
			<span class="soft small">{offerText(offer, season)}</span>
			{#if isTooLateWithout}<span class="tag tag--special seed__loss">Only in time with {offer.speed.speedGro?.name}</span>{/if}
			{#if offer.profit < 0}<span class="tag tag--special seed__loss">Costs more than it earns</span>{/if}
		</span>
	</a>
	<div class="seed__count" role="group" aria-label="{crop.name} seeds">
		{#if count > 0}
			<button class="button button--plain seed__max" type="button" aria-label="As many {crop.name} seeds as you can buy" disabled={count >= most} onclick={() => oncount(most)}>Max</button>
			<button class="button button--plain seed__step" type="button" aria-label="One {crop.name} less" onclick={() => oncount(count - 1)}>−</button>
			<NumberField label="How many {crop.name} seeds" value={count} most={MAX_SEEDS} onnumber={oncount} />
		{/if}
		<button class="button button--plain seed__step" type="button" aria-label="One {crop.name} more" disabled={count >= most} onclick={() => oncount(count + 1)}>+</button>
	</div>
	{#if count > 0 && offer.choices.length > 1}<SpeedPicker {offer} onpick={onspeed} />{/if}
</div>

<style>
	.seed {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: end;
		gap: 0 0.5rem;
		padding: 0.4rem 0.6rem 0.4rem 0.75rem;
	}

	.seed--picked {
		background: color-mix(in srgb, var(--gold) 22%, var(--panel));
	}

	/* When the buttons need the room, they go under the name. */
	.seed__item {
		flex: 1 1 11rem;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-width: 0;
		min-height: 3.25rem;
		color: inherit;
		text-decoration: none;
	}

	.seed__slot {
		flex: none;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		background: var(--slot);
		box-shadow: inset 0 0 0 2px var(--line);
	}

	.seed__text {
		display: grid;
		gap: 0.1rem;
		min-width: 0;
		line-height: 1.35;
	}

	.seed__name {
		justify-self: start;
		font-weight: 700;
	}

	.seed__loss {
		justify-self: start;
	}

	.seed__count {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	.seed__count :global(.number-field) {
		width: 3.75rem;
		min-height: var(--touch);
		padding-inline: 0.25rem;
		text-align: center;
	}

	.seed__step {
		width: var(--touch);
		padding: 0;
		font-size: 1.5rem;
	}

	.seed__max {
		padding-inline: 0.7rem;
	}
</style>
