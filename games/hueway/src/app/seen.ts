/**
 * The seen log: every board the player has been shown, by shape (a board
 * turned or mirrored counts as the same). It answers "have I had this one
 * before?". Kept apart from the save, so a progress reset keeps it.
 */
import { codeOf, shapeOf } from '../core/code.ts';
import type { Puzzle } from '../core/types.ts';

export interface SeenBoard {
	/** The code of the board as last shown. */
	code: string;
	/** Times shown, each with a different puzzle id (reopening one board doesn't count). */
	n: number;
	/** The ids it was shown as, newest last (a few). */
	ids: string[];
	/** When it was last shown (ms). */
	last: number;
}

const KEY = 'hueway:seen';
/** How many boards the log keeps. The oldest drop off. Tune here. */
const KEEP = 2000;

let log: Record<string, SeenBoard> | null = null;

function read(): Record<string, SeenBoard> {
	if (log) return log;
	try {
		log = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, SeenBoard>;
	} catch {
		log = {};
	}
	return log;
}

function write() {
	const all = read();
	const keys = Object.keys(all);
	if (keys.length > KEEP) {
		keys.sort((a, b) => all[a].last - all[b].last);
		for (const k of keys.slice(0, keys.length - KEEP)) delete all[k];
	}
	try {
		localStorage.setItem(KEY, JSON.stringify(all));
	} catch {
		// Storage full or blocked: the log is only a helper.
	}
}

/** Notes a board as shown. Returns how many times it had been shown before, as another puzzle. */
export function noteSeen(p: Puzzle): number {
	const all = read();
	const key = shapeOf(p);
	const hit = all[key];
	if (hit && hit.ids.includes(p.id)) return hit.n - 1;
	const before = hit?.n ?? 0;
	all[key] = { code: codeOf(p), n: before + 1, ids: [...(hit?.ids ?? []), p.id].slice(-5), last: Date.now() };
	write();
	return before;
}

/** The log, newest first. */
export const seenList = (): (SeenBoard & { shape: string })[] =>
	Object.entries(read())
		.map(([shape, b]) => ({ ...b, shape }))
		.sort((a, b) => b.last - a.last);

export function clearSeen() {
	log = {};
	write();
}

/** Where a puzzle id came from, in words. */
export function whereFrom(id: string): string {
	let m = /^daily-(\d{4}-\d\d-\d\d)$/.exec(id);
	if (m) return `Daily ${m[1]}`;
	m = /^practice-(\w+)-(\d+)$/.exec(id);
	if (m) return `Practice ${m[1]} #${Number(m[2]) + 1}`;
	m = /^clock-daily-(\d{4}-\d\d-\d\d)-(\d+)$/.exec(id);
	if (m) return `Today’s clock ${m[1]}, board ${Number(m[2]) + 1}`;
	m = /^clock-\w+-(\d+)$/.exec(id);
	if (m) return `Clock run, board ${Number(m[1]) + 1}`;
	m = /^road-(\d+)-(\d+)$/.exec(id);
	if (m) return `Road trip ${Number(m[1]) + 1}, stop ${Number(m[2]) + 1}`;
	if (id.startsWith('code-')) return 'From a code';
	return id;
}
