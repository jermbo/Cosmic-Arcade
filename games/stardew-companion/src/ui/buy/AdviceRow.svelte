<script lang="ts">
	import type { Advice } from '../../core/buy.ts';
	import type { Season } from '../../core/types.ts';
	import { link } from '../../state/route.svelte.ts';
	import ItemPicture from '../parts/ItemPicture.svelte';
	import { goldText } from '../season/plan-text.ts';
	import { adviceName, readyText } from './buy-text.ts';

	/** One thing to buy, with what it costs and what it earns. The best one is bigger and says "Buy". */
	let { advice, season, isBest = false }: { advice: Advice; season: Season; isBest?: boolean } = $props();
</script>

<a class={['advice', isBest && 'advice--best']} href={link('item', advice.offer.item.id)}>
	<span class="advice__slot" data-part="picture"><ItemPicture item={advice.offer.crop} size={isBest ? '3rem' : undefined} /></span>
	<span class="advice__text">
		<span class="advice__name">{isBest ? 'Buy ' : ''}<span data-part="name">{adviceName(advice)}</span></span>
		<span class="soft small">Costs {goldText(advice.cost)}. {readyText(advice, season)}.</span>
	</span>
	<span class="advice__earns">{#if !isBest}<span class="visually-hidden">Earns </span>{/if}+{goldText(advice.earns)}{#if isBest}<span class="advice__word">profit</span>{/if}</span>
</a>

<style>
	.advice {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.75rem;
		padding: 0.55rem 0.75rem;
		color: inherit;
		text-decoration: none;
		line-height: 1.35;
	}

	.advice__slot {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		background: var(--slot);
		box-shadow: inset 0 0 0 2px var(--line);
	}

	.advice__text {
		display: grid;
		gap: 0.1rem;
	}

	.advice__name {
		font-weight: 700;
	}

	.advice__earns {
		color: var(--green);
		font-weight: 800;
		font-variant-numeric: tabular-nums;
	}

	.advice__word {
		margin-inline-start: 0.35em;
		font-size: 1rem;
		font-weight: 600;
	}

	/* The gold goes under the words, so the name has room. */
	.advice--best {
		grid-template-columns: auto minmax(0, 1fr);
		row-gap: 0.25rem;
		padding: 0.8rem 0.9rem 0.9rem;
	}

	.advice--best .advice__slot {
		width: 3.75rem;
		height: 3.75rem;
	}

	.advice--best .advice__name {
		font: 600 1.35rem/1.15 var(--font-title);
	}

	.advice--best .advice__earns {
		grid-column: 2;
		font-size: 1.25rem;
	}
</style>
