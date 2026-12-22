/** Flipping cards: the deck, the cards that were just dealt, double-tap guards and flips that happen by themselves. */
import type { Card } from '../core/deck.ts';
import { draw } from '../core/deck.ts';
import { app } from './app.svelte.ts';

/** The cards that were flipped a moment ago. When one shows up, it is tossed onto the table. */
const dealt = new Map<string, number>();
const FRESH_MS = 600;
const keyOf = (card: Card) => card.suit + card.rank;
export const markDealt = (card: Card) => void dealt.set(keyOf(card), performance.now());
export const isFresh = (card: Card) => performance.now() - (dealt.get(keyOf(card)) ?? -Infinity) < FRESH_MS;

/** How long a card that only gives words stays in view. */
export const REVEAL_MS = 1600;

export const COOLDOWN_MS = 450;

/** False for a moment after a button appears, so the second tap of a double tap does nothing. Call it when the component starts. */
export function settledSince() {
	const shown = performance.now();
	return () => performance.now() - shown > COOLDOWN_MS;
}

/** Takes the top card of the restaurant's deck, even when several are taken in one go. */
export function drawCard() {
	let card!: Card;
	app.update((d) => {
		const next = draw(d.deck);
		card = next.card;
		return { ...d, deck: next.deck };
	});
	return card;
}

/**
 * A card the helper flips by itself, to spark an idea before anyone has to ask. With the
 * crew's own deck it uses a card of its own, so their deck is left alone.
 */
export function spark() {
	const card = app.data.settings.ownDeck ? draw([]).card : drawCard();
	markDealt(card);
	return card;
}

/** A short wait before a card that flips by itself, so each one is seen to land. */
const AUTO_MS = 350;

/**
 * Flips a card for a place that waits for one. `slot` names that place, and is null when
 * nothing waits. A crew with its own deck flips for itself, so nothing happens here.
 * Call it when the component starts.
 */
export function autoFlip(slot: () => string | null, onCard: (card: Card) => void, delay: () => number = () => AUTO_MS) {
	// Only a change of place, deck or delay starts the wait again.
	const at = $derived(slot());
	const own = $derived(app.data.settings.ownDeck);
	const ms = $derived(delay());
	$effect(() => {
		if (at === null || own) return;
		const t = setTimeout(() => onCard(spark()), ms);
		return () => clearTimeout(t);
	});
}
