import { load, remove, save } from '../store/storage.ts';
import type { RunState } from './run.ts';

// The key stays v1 while Klonk is in play-tests. When the shape changes, a saved run that does not fit
// is dropped on load, not moved. Bump the key once the rules are locked.
const RUN_KEY = 'solitary.klonk.run.v1';
const BEST_KEY = 'solitary.klonk.bests.v1';

/** A saved run has the shape this build expects. Add a check here when the shape changes. */
function fits(run: Partial<RunState>): run is RunState {
	if (run.v !== 1 || !run.stats || !Array.isArray(run.charms) || !run.upgrades) return false;
	const table = run.table;
	if (table && (typeof table.pass !== 'number' || typeof table.passes !== 'number')) return false;
	return true;
}

export function loadRun(): RunState | null {
	const run = load<Partial<RunState>>(RUN_KEY, {});
	if (fits(run)) return run;
	if (run.v !== undefined) remove(RUN_KEY);
	return null;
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
