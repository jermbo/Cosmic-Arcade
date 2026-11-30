/** Writes the next chalkboard entry from what the crew has done before. */
import type { ChalkKind, ChalkLine } from '../data/chalk.ts';
import { CHALK, CODE_WAIT } from '../data/chalk.ts';
import type { Rng } from './deck.ts';

/** What the chalkboard remembers of a finished session. */
export interface Past {
	client: string;
	place: string;
	dish: string;
}

export interface ChalkEntry {
	/** The number of the session that added it, from 1. */
	n: number;
	kind: ChalkKind;
	text: string;
	date: string;
}

/** Used when the crew did not name a client, place or dish. */
const FALLBACK: Past = { client: 'your last guest', place: 'that last stop', dish: 'that dish' };

/** The session that just ended is the last one in `history`. */
export function writeChalk(history: Past[], restaurant: string, date: string, rng: Rng = Math.random, lines: ChalkLine[] = CHALK): ChalkEntry {
	const n = history.length;
	const line = lines[(Math.max(1, n) - 1) % lines.length];
	// Prefer an older session, so the board feels like it remembers.
	const older = history.length > 1 ? history.slice(0, -1) : history;

	const fill = (key: keyof Past) => {
		const named = older.filter((p) => p[key].trim());
		const from = named.length ? named : history.filter((p) => p[key].trim());
		return from.length ? from[Math.floor(rng() * from.length)][key].trim() : FALLBACK[key];
	};

	const text = line.text
		.replace(/\{(client|place|dish)\}/g, (_, key: keyof Past) => fill(key))
		.replace(/\{restaurant\}/g, restaurant.trim() || 'your restaurant');

	// A fallback can open a sentence, so the first letter is always a capital.
	return { n, kind: line.kind, text: text.charAt(0).toUpperCase() + text.slice(1), date };
}

/** True while a code entry is still scrambled. */
export const isScrambled = (entry: ChalkEntry, sessions: number) => entry.kind === 'code' && sessions < entry.n + CODE_WAIT;

/** Every letter moves five places along the alphabet. */
export function scramble(text: string): string {
	return text.replace(/[a-z]/gi, (c) => {
		const base = c <= 'Z' ? 65 : 97;
		return String.fromCharCode(((c.charCodeAt(0) - base + 5) % 26) + base);
	});
}
