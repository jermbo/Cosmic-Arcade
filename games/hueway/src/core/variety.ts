/**
 * The variety report: make many boards the way the game does, and count how
 * many are different. "Same shape" also counts a board turned or mirrored as
 * the same one.
 */
import { codeOf, shapeOf } from './code.ts';
import { addDays, levelOfDay } from './daily.ts';
import { clockSize, makeClockBoard } from './endless.ts';
import { makePuzzle } from './generate.ts';
import { solve } from './solve.ts';
import type { Level, Puzzle } from './types.ts';
import { LEVEL_SHAPE, LEVELS } from './types.ts';

export type VarietyJob = 'clock' | 'practice' | 'daily';

export interface VarietyRow {
	label: string;
	made: number;
	/** Different boards, exactly. */
	codes: number;
	/** Different boards, counting turns and mirrors as the same. */
	shapes: number;
	/** How often the most common shape came up. */
	top: number;
	/** The code of that shape (to look it up). */
	topCode: string;
	/** Boards a player can also solve another way, with a line that touches itself. */
	loose: number;
	/** The code of one of them. */
	looseCode: string;
}

/** The boards the clock run shows first. Tune here. */
export const CLOCK_BOARDS = 8;

function tally(label: string, boards: Puzzle[]): VarietyRow {
	const codes = new Set(boards.map(codeOf));
	const shapes = new Map<string, { n: number; code: string }>();
	for (const p of boards) {
		const k = shapeOf(p);
		const hit = shapes.get(k);
		if (hit) hit.n++;
		else shapes.set(k, { n: 1, code: codeOf(p) });
	}
	let top = { n: 0, code: '' };
	for (const v of shapes.values()) if (v.n > top.n) top = v;
	const loose = boards.filter((p) => solve(p.w, p.h, p.pairs, 2, 400000, true).count > 1);
	return { label, made: boards.length, codes: codes.size, shapes: shapes.size, top: top.n, topCode: top.code, loose: loose.length, looseCode: loose[0] ? codeOf(loose[0]) : '' };
}

/** The work of one report, as steps, so a caller can show progress between them. */
export function varietySteps(job: VarietyJob, samples: number, today: string): { label: string; make: () => VarietyRow }[] {
	if (job === 'clock') {
		return Array.from({ length: CLOCK_BOARDS }, (_, n) => ({
			label: `#${n + 1} · ${clockSize(n)}×${clockSize(n)}`,
			make: () => tally(`#${n + 1} · ${clockSize(n)}×${clockSize(n)}`, Array.from({ length: samples }, (_, r) => makeClockBoard(`variety-${r}`, n))),
		}));
	}
	if (job === 'practice') {
		return LEVELS.map((l) => {
			const label = `${l[0].toUpperCase()}${l.slice(1)} ${LEVEL_SHAPE[l].size}×${LEVEL_SHAPE[l].size}`;
			return { label, make: () => tally(label, Array.from({ length: samples }, (_, n) => makePuzzle(`practice-${l}-${n}`, `hueway-practice-${l}-${n}`, l))) };
		});
	}
	// Daily: the next days from today, grouped by level.
	const days = Array.from({ length: samples }, (_, i) => addDays(today, i));
	const byLevel = new Map<Level, string[]>();
	for (const d of days) byLevel.set(levelOfDay(d), [...(byLevel.get(levelOfDay(d)) ?? []), d]);
	return LEVELS.filter((l) => byLevel.has(l)).map((l) => {
		const label = `${l[0].toUpperCase()}${l.slice(1)} days`;
		return { label, make: () => tally(label, byLevel.get(l)!.map((d) => makePuzzle(`daily-${d}`, `hueway-daily-${d}`, l))) };
	});
}
