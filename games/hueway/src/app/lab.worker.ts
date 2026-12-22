/** The lab's worker: checks boards and runs variety reports without freezing the screen. */
import { checkBoard } from '../core/code.ts';
import type { Pair } from '../core/types.ts';
import type { VarietyJob } from '../core/variety.ts';
import { varietySteps } from '../core/variety.ts';

export type LabAsk =
	| { id: number; kind: 'check'; size: number; pairs: Pair[] }
	| { id: number; kind: 'variety'; job: VarietyJob; samples: number; today: string };

const ctx = self as unknown as { postMessage(m: unknown): void; onmessage: ((e: MessageEvent<LabAsk>) => void) | null };

ctx.onmessage = (e) => {
	const ask = e.data;
	if (ask.kind === 'check') {
		ctx.postMessage({ id: ask.id, kind: 'check', result: checkBoard(ask.size, ask.pairs, 1_500_000) });
		return;
	}
	const steps = varietySteps(ask.job, ask.samples, ask.today);
	const rows = [];
	for (const [i, step] of steps.entries()) {
		ctx.postMessage({ id: ask.id, kind: 'progress', done: i, total: steps.length, label: step.label });
		rows.push(step.make());
		ctx.postMessage({ id: ask.id, kind: 'row', row: rows[rows.length - 1] });
	}
	ctx.postMessage({ id: ask.id, kind: 'done', rows });
};
