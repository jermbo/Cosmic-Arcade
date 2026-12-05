<script lang="ts">
	/**
	 * Gets one card: from the shuffled deck, or from the crew's own deck by asking which card
	 * they flipped. With `reveal`, the card shows for a moment, for flips that only give words.
	 */
	import { untrack } from 'svelte';
	import type { Card } from '../core/deck.ts';
	import { app } from './app.svelte.ts';
	import CardPicker from './CardPicker.svelte';
	import { COOLDOWN_MS, REVEAL_MS, drawCard, markDealt, settledSince } from './cards.svelte.ts';
	import PlayingCard from './PlayingCard.svelte';

	let {
		label = 'Flip a card',
		describe,
		reveal,
		onCard,
		className = 'btn primary',
	}: { label?: string; describe?: string; reveal?: boolean; onCard: (card: Card) => void; className?: string } = $props();

	let picking = $state(false);
	// A short rest after a flip, so a double tap never burns a second card.
	let resting = $state(false);
	$effect(() => {
		if (!resting) return;
		const t = setTimeout(() => (resting = false), COOLDOWN_MS);
		return () => clearTimeout(t);
	});

	const settled = settledSince();
	let button: HTMLButtonElement;
	let shown = $state.raw<{ card: Card; n: number; into: Element } | null>(null);
	$effect(() => {
		if (!shown) return;
		const t = setTimeout(() => (shown = null), REVEAL_MS);
		return () => clearTimeout(t);
	});

	const take = (card: Card) => {
		resting = true;
		markDealt(card);
		onCard(card);
		// Inside a sheet the card must be part of the sheet, or the sheet would cover it.
		const into = button?.closest('dialog, .app');
		if (reveal && into) shown = { card, n: (shown?.n ?? 0) + 1, into };
	};

	const flip = () => {
		if (resting || !settled()) return;
		if (app.data.settings.ownDeck) {
			picking = true;
			return;
		}
		take(drawCard());
	};

	/** Moves the shown card to the end of the sheet or the page. */
	const portal = (node: HTMLElement) => {
		untrack(() => shown?.into)?.append(node);
		return () => node.remove();
	};
</script>

<button bind:this={button} type="button" class={className} aria-label={describe} onclick={flip}>{app.data.settings.ownDeck ? `${label} (yours)` : label}</button>
{#if picking}
	<CardPicker
		onClose={() => (picking = false)}
		onPick={(card) => {
			picking = false;
			take(card);
		}}
	/>
{/if}
{#if shown}
	{#key shown.n}
		<div class="reveal" {@attach portal}><PlayingCard card={shown.card} /></div>
	{/key}
{/if}
