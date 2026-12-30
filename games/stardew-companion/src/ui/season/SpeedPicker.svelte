<script lang="ts">
	import type { Offer } from '../../core/plan.ts';
	import type { ItemId } from '../../core/types.ts';
	import { shortName, shortMore, speedText } from './speed-text.ts';

	/** The Speed-Gro for a seed in the plan. Each button tells what one plant earns more or less with it. */
	let { offer, onpick }: { offer: Offer; onpick: (speedGro: ItemId | null) => void } = $props();
</script>

<div class="speeds">
	<div class="speeds__choices" role="group" aria-label="Speed-Gro for {offer.crop.name}">
		{#each offer.choices as choice (choice.speedGro?.id ?? 'none')}
			{const isPicked = $derived(choice.speedGro === offer.speed.speedGro)}
			<button class="chip speeds__choice" type="button" aria-pressed={isPicked} disabled={choice.days.length === 0} onclick={() => onpick(choice.speedGro?.id ?? null)}>
				<span>{shortName(choice)}</span>
				<span class="speeds__more">{#if isPicked}<span aria-hidden="true">✓ </span>{/if}{shortMore(choice, offer)}</span>
			</button>
		{/each}
	</div>
	<p class="soft small" aria-live="polite">{speedText(offer)}</p>
</div>

<style>
	.speeds {
		flex: 1 0 100%;
		display: grid;
		gap: 0.3rem;
		padding-block: 0.35rem 0.3rem;
	}

	/* All four fit next to each other on a 360px phone. */
	.speeds__choices {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.2rem;
	}

	.speeds__choice {
		display: grid;
		align-content: center;
		justify-items: center;
		gap: 0;
		padding: 0.25rem 0.1rem;
		font-size: 0.8125rem;
		line-height: 1.25;
		text-align: center;
	}

	/* The check mark stands in front of the gold, where there is room. */
	.speeds__choice::before {
		content: none !important;
	}

	.speeds__choice:disabled {
		color: var(--ink-soft);
	}

	.speeds__more {
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
	}
</style>
