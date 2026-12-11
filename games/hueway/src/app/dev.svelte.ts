/**
 * Dev mode: the lab and its helpers. Off until the secret door (tap the logo
 * 7 times, or open the game with ?dev). Kept apart from the save.
 */
import type { Pair } from '../core/types.ts';

export interface DevState {
	/** The lab button and board chips show. */
	on: boolean;
	/** A chip under each board: its code, times seen, and how hard it is. */
	chips: boolean;
	/** The Clock run's clock stands still. */
	freezeClock: boolean;
}

const KEY = 'hueway:dev';

function load(): DevState {
	const base: DevState = { on: false, chips: true, freezeClock: false };
	try {
		const got = { ...base, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<DevState>) };
		if (new URLSearchParams(location.search).has('dev')) got.on = true;
		return got;
	} catch {
		return base;
	}
}

export const dev = $state<DevState>(load());

export function setDev(patch: Partial<DevState>) {
	Object.assign(dev, patch);
	try {
		localStorage.setItem(KEY, JSON.stringify(dev));
	} catch {
		// Blocked storage: dev mode lasts this visit only.
	}
}

/** Taps on the logo that open the lab. Tune here. */
export const DOOR_TAPS = 7;
const DOOR_WINDOW_MS = 1500;

/** Counts quick taps. `open` runs on the DOOR_TAPS-th tap in a row. */
export function secretDoor(open: () => void) {
	let taps = 0;
	let timer = 0;
	return () => {
		taps++;
		clearTimeout(timer);
		timer = window.setTimeout(() => (taps = 0), DOOR_WINDOW_MS);
		if (taps >= DOOR_TAPS) {
			taps = 0;
			open();
		}
	};
}

/** The maker's board, kept while the game is open (and as a draft between visits). */
export interface Draft {
	size: number;
	/** b is -1 while the second dot is not placed yet. */
	pairs: Pair[];
}

const DRAFT_KEY = 'hueway:draft';
const MADE_KEY = 'hueway:made';

export function loadDraft(): Draft {
	try {
		const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null') as Draft | null;
		if (d && d.size >= 4 && d.size <= 9 && Array.isArray(d.pairs)) return d;
	} catch {
		// Fall through to a new board.
	}
	return { size: 5, pairs: [] };
}

export function saveDraft(d: Draft) {
	try {
		localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
	} catch {
		// Not kept: fine.
	}
}

/** Puzzles saved from the maker: their codes, newest first. */
export interface Made {
	code: string;
	on: number;
	guesses: number;
}

export function loadMade(): Made[] {
	try {
		return JSON.parse(localStorage.getItem(MADE_KEY) ?? '[]') as Made[];
	} catch {
		return [];
	}
}

export function saveMade(list: Made[]) {
	try {
		localStorage.setItem(MADE_KEY, JSON.stringify(list));
	} catch {
		// Not kept: fine.
	}
}

export type LabTab = 'look' | 'make' | 'variety' | 'tools';

/** Where the lab was, so it comes back the same after playing a puzzle from it. */
export const labView = $state<{ tab: LabTab; code: string }>({ tab: 'look', code: '' });
