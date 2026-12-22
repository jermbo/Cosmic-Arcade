/**
 * Which show plays when a window is mended. They are dealt like a shuffled deck:
 * all of them play once before any comes back, and never the same one twice in a row.
 * The shows themselves are in src/ui/win/shows.ts.
 */
import { shuffle } from '../core/rng.ts';

export const WIN_SHOWS = ['bounce', 'every-tile', 'cannonball', 'split-up'] as const;
export type WinShow = (typeof WIN_SHOWS)[number];

export interface WinDeck {
	/** Shows still to play before the next shuffle, next one first. */
	left: WinShow[];
	last: WinShow | null;
}

export const freshDeck = (): WinDeck => ({ left: [], last: null });

/** Takes the next show, and gives back the deck without it. */
export function dealShow(deck: WinDeck, rng: () => number = Math.random): { show: WinShow; deck: WinDeck } {
	// A saved deck can name a show that a later version took out.
	let left = deck.left.filter((s) => WIN_SHOWS.includes(s));
	if (!left.length) {
		left = shuffle([...WIN_SHOWS], rng);
		if (left[0] === deck.last) left.push(left.shift()!);
	}
	const [show, ...rest] = left;
	return { show, deck: { left: rest, last: show } };
}
