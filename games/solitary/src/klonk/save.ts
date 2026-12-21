import { load, remove, save } from '../store/storage.ts';
import type { RunState } from './run.ts';

// v1: the first Klonk save. A change of shape bumps the key: old runs are dropped, not moved.
const RUN_KEY = 'solitary.klonk.run.v1';
const BEST_KEY = 'solitary.klonk.bests.v1';

export function loadRun(): RunState | null {
	const run = load<Partial<RunState>>(RUN_KEY, {});
	return run.v === 1 && run.stats ? (run as RunState) : null;
}

export function saveRun(run: RunState) {
	if (run.tutorial) return; // the tutorial never replaces a real run
	save(RUN_KEY, run);
}

export function clearRun() {
	remove(RUN_KEY);
}

export interface KlonkBests {
	runs: number;
	wins: number;
	/** The most tables cleared in one run. */
	bestTables: number;
	bestStreak: number;
	seenHow: boolean;
}

const NO_BESTS: KlonkBests = { runs: 0, wins: 0, bestTables: 0, bestStreak: 0, seenHow: false };

export function getBests(): KlonkBests {
	return load(BEST_KEY, NO_BESTS);
}

export function updateBests(patch: (bests: KlonkBests) => Partial<KlonkBests>) {
	const bests = getBests();
	save(BEST_KEY, { ...bests, ...patch(bests) });
}
