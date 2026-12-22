/** Talks to the lab worker. A new check stops the last one, so typing stays quick. */
import type { Check } from '../core/code.ts';
import type { Pair } from '../core/types.ts';
import type { VarietyJob, VarietyRow } from '../core/variety.ts';
import type { LabAsk } from './lab.worker.ts';

const makeWorker = () => new Worker(new URL('./lab.worker.ts', import.meta.url), { type: 'module' });

let checker: Worker | null = null;
let checking: ((r: Check | null) => void) | null = null;
let next = 1;

/** Checks a board. Resolves null if a newer check replaced it. */
export function checkInWorker(size: number, pairs: Pair[]): Promise<Check | null> {
	if (checking) {
		// Still busy with an old board: stop it.
		checker?.terminate();
		checker = null;
		checking(null);
		checking = null;
	}
	const w = (checker ??= makeWorker());
	const id = next++;
	return new Promise((resolve) => {
		checking = resolve;
		w.onmessage = (e: MessageEvent<{ id: number; result: Check }>) => {
			if (e.data.id !== id) return;
			checking = null;
			resolve(e.data.result);
		};
		w.postMessage({ id, kind: 'check', size, pairs: pairs.map((p) => ({ a: p.a, b: p.b })) } satisfies LabAsk);
	});
}

export interface VarietyRun {
	stop: () => void;
}

/** Runs a variety report. `onRow` gets each row as it is ready. */
export function runVariety(
	job: VarietyJob,
	samples: number,
	today: string,
	on: { progress: (done: number, total: number, label: string) => void; row: (r: VarietyRow) => void; done: () => void },
): VarietyRun {
	const w = makeWorker();
	const id = next++;
	w.onmessage = (e: MessageEvent<{ id: number; kind: string; done: number; total: number; label: string; row: VarietyRow }>) => {
		const m = e.data;
		if (m.id !== id) return;
		if (m.kind === 'progress') on.progress(m.done, m.total, m.label);
		else if (m.kind === 'row') on.row(m.row);
		else if (m.kind === 'done') {
			on.done();
			w.terminate();
		}
	};
	w.postMessage({ id, kind: 'variety', job, samples, today } satisfies LabAsk);
	return { stop: () => w.terminate() };
}
