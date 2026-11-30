/** One standard deck of 52 cards. */

export const SUITS = ['H', 'D', 'C', 'S'] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

export interface Card {
	suit: Suit;
	/** 0 is the ace, 12 is the king. */
	rank: number;
}

export type Rng = () => number;

export const SUIT_NAME: Record<Suit, string> = { H: 'Hearts', D: 'Diamonds', C: 'Clubs', S: 'Spades' };
const RANK_NAME: Record<string, string> = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' };

export const isRed = (card: Card) => card.suit === 'H' || card.suit === 'D';
export const rankLabel = (card: Card) => RANKS[card.rank];
export const cardName = (card: Card) => `${RANK_NAME[rankLabel(card)] ?? rankLabel(card)} of ${SUIT_NAME[card.suit]}`;

export function shuffled(rng: Rng = Math.random): Card[] {
	const deck: Card[] = SUITS.flatMap((suit) => RANKS.map((_, rank) => ({ suit, rank })));
	for (let i = deck.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[deck[i], deck[j]] = [deck[j], deck[i]];
	}
	return deck;
}

/** Takes the top card. An empty deck is shuffled again first. */
export function draw(deck: Card[], rng: Rng = Math.random): { card: Card; deck: Card[] } {
	const from = deck.length ? deck : shuffled(rng);
	const [card, ...rest] = from;
	return { card, deck: rest };
}

export const isCard = (x: unknown): x is Card => {
	const c = x as Card;
	return !!c && SUITS.includes(c.suit) && Number.isInteger(c.rank) && c.rank >= 0 && c.rank < RANKS.length;
};
