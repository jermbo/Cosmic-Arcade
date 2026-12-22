/**
 * Puzzle codes. A code holds the board size and every dot, so it rebuilds any
 * puzzle: a daily, a clock board or one made by hand. The solver finds its answer.
 *
 * "7F-3K9Q-…": the size (7×7), the number of colors (F = 6), then the dots
 * packed into one big number, written in Crockford base 32 (no I, L, O or U).
 * Colors don't count: the same dots in any colors give the same code.
 */
import { solve } from './solve.ts';
import type { SolveResult } from './solve.ts';
import type { Level, Pair, Puzzle } from './types.ts';
import { PALETTE } from './types.ts';

const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const MIN_SIZE = 4;
export const MAX_SIZE = 9;

/** Pairs in one fixed order: each pair low cell first, pairs by their low cell. */
export const tidy = (pairs: Pair[]): Pair[] =>
	pairs.map(({ a, b }) => (a < b ? { a, b } : { a: b, b: a })).sort((x, y) => x.a - y.a);

/** How many base-32 digits a size and color count need. */
function digits(cells: number, colors: number): number {
	let max = BigInt(cells) ** BigInt(colors * 2) - 1n;
	let d = 0;
	while (max > 0n) {
		max /= 32n;
		d++;
	}
	return Math.max(1, d);
}

/** The code of a square board. */
export function puzzleCode(size: number, pairs: Pair[]): string {
	const cells = size * size;
	let v = 0n;
	for (const { a, b } of tidy(pairs)) v = (v * BigInt(cells) + BigInt(a)) * BigInt(cells) + BigInt(b);
	let body = '';
	for (let i = digits(cells, pairs.length); i > 0; i--) {
		body = ABC[Number(v % 32n)] + body;
		v /= 32n;
	}
	const groups = body.match(/.{1,4}/g) ?? [];
	return [`${size}${String.fromCharCode(64 + pairs.length)}`, ...groups].join('-');
}

export type Decoded = { ok: true; size: number; pairs: Pair[] } | { ok: false; why: string };

/** Reads a code. Forgives spaces, dashes, lower case, and O / I / L typed for 0 / 1. */
export function readCode(text: string): Decoded {
	const raw = text.toUpperCase().replace(/[\s-]/g, '');
	if (raw.length < 3) return { ok: false, why: 'That code is too short.' };
	const size = Number(raw[0]);
	if (!(size >= MIN_SIZE && size <= MAX_SIZE)) return { ok: false, why: `The first sign is the size: ${MIN_SIZE} to ${MAX_SIZE}.` };
	const colors = raw.charCodeAt(1) - 64;
	if (!(colors >= 1 && colors <= PALETTE)) return { ok: false, why: 'The second sign is the number of colors: A to J.' };
	const body = raw.slice(2).replace(/O/g, '0').replace(/[IL]/g, '1');
	const cells = size * size;
	if (body.length !== digits(cells, colors)) return { ok: false, why: 'Some signs are missing or extra.' };
	let v = 0n;
	for (const ch of body) {
		const d = ABC.indexOf(ch);
		if (d < 0) return { ok: false, why: `“${ch}” is not in a code.` };
		v = v * 32n + BigInt(d);
	}
	const flat: number[] = [];
	for (let i = 0; i < colors * 2; i++) {
		flat.unshift(Number(v % BigInt(cells)));
		v /= BigInt(cells);
	}
	if (v !== 0n) return { ok: false, why: 'That code is not a real board.' };
	const pairs: Pair[] = [];
	for (let i = 0; i < flat.length; i += 2) pairs.push({ a: flat[i], b: flat[i + 1] });
	if (new Set(flat).size !== flat.length) return { ok: false, why: 'Two dots sit on one square.' };
	return { ok: true, size, pairs };
}

/** A cell after one of the 8 turns and mirrors of the board. */
function turn(size: number, cell: number, k: number): number {
	let x = cell % size;
	let y = Math.floor(cell / size);
	for (let i = 0; i < k % 4; i++) [x, y] = [size - 1 - y, x];
	if (k >= 4) x = size - 1 - x;
	return y * size + x;
}

/** The same key for a board and all its turns and mirrors: two boards with one key are the same puzzle. */
export function shapeKey(size: number, pairs: Pair[]): string {
	let best = '';
	for (let k = 0; k < 8; k++) {
		const code = puzzleCode(size, pairs.map(({ a, b }) => ({ a: turn(size, a, k), b: turn(size, b, k) })));
		if (!best || code < best) best = code;
	}
	return best;
}

export const codeOf = (p: Puzzle) => puzzleCode(p.w, p.pairs);
export const shapeOf = (p: Puzzle) => shapeKey(p.w, p.pairs);

/** The level whose board has this size (4×4 counts as Easy). */
export const levelOfSize = (size: number): Level => (['easy', 'easy', 'medium', 'hard', 'expert', 'master'] as const)[Math.max(0, Math.min(5, size - 4))];

/** Typical solver guesses per size (the middle of many made puzzles). Tune here. */
export const TYPICAL_GUESSES: Record<number, number> = { 4: 1, 5: 3, 6: 13, 7: 30, 8: 132, 9: 582 };

/** How hard a puzzle is for its size, from the solver's guesses. */
export function difficulty(size: number, guesses: number): { label: 'Gentle' | 'Typical' | 'Tough'; ratio: number } {
	const ratio = guesses / Math.max(1, TYPICAL_GUESSES[size] ?? 1);
	return { label: ratio < 0.5 ? 'Gentle' : ratio <= 2 ? 'Typical' : 'Tough', ratio };
}

export interface Check extends SolveResult {
	/** Lines of only two squares in the first answer (dots side by side): allowed, but dull. */
	short: number;
	/**
	 * Every way to solve it, up to MAX_WAYS: lines may touch themselves here.
	 * Puzzles are made so no line touches itself, but the game accepts any full
	 * board, so all of these win.
	 */
	loose: SolveResult;
}

/** The most ways to solve a board the lab lists. Tune here. */
export const MAX_WAYS = 24;

/** Solves a board: answers by the puzzle rule (up to 2), and every way that wins (up to MAX_WAYS). */
export function checkBoard(size: number, pairs: Pair[], budget = 400000): Check {
	const res = solve(size, size, pairs, 2, budget);
	const short = res.paths ? res.paths.filter((l) => l.length < 3).length : 0;
	const loose = solve(size, size, pairs, MAX_WAYS, budget, true);
	return { ...res, short, loose };
}

/** Every way to solve a board, the puzzle-rule answers first. */
export function waysOf(check: Check): number[][][] {
	const seen = new Set<string>();
	const out: number[][][] = [];
	for (const a of [...check.answers, ...check.loose.answers]) {
		const key = JSON.stringify(a);
		if (seen.has(key)) continue;
		seen.add(key);
		out.push(a);
	}
	return out;
}

/** The answer the lab shows and hints follow: the first by the puzzle rule, or else the first way that wins. */
export const answerOf = (check: Check): number[][] | null => check.paths ?? check.loose.paths;

/** A playable puzzle from a code, or null if it can't be solved. Any full board wins, so more than one way is fine. */
export function puzzleFromCode(size: number, pairs: Pair[], check: Check): Puzzle | null {
	const solution = answerOf(check);
	if (!solution) return null;
	const code = puzzleCode(size, pairs);
	return { id: `code-${code}`, seed: 0, level: levelOfSize(size), w: size, h: size, pairs, solution };
}
