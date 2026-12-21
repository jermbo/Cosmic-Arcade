import { CONFIG } from './config.ts';
import type { CarId } from './config.ts';
import type { DailySave } from './daily.ts';
import type { TopperId } from './levels/types.ts';
import type { SavedReplay } from './sim/replay.ts';

/** What the game keeps between visits, in the storage of the browser. */

export interface LevelSave {
	best: number;
	bestChain: number;
	/** One flag for each goal of the junction, true when it was reached once. */
	goals: boolean[];
	/** One flag for each odd job, true when it was done once. */
	jobs?: boolean[];
	replay?: SavedReplay;
	/** The roll of the traffic now, and the best score on it. A retry plays the same roll. */
	seed?: number;
	seedBest: number;
	/** Best score with each car. */
	carBest?: Partial<Record<CarId, number>>;
}

export interface SaveData {
	tutorialDone: boolean;
	settings: { master: number; sfx: number; music: number; shake: number };
	levels: Record<string, LevelSave>;
	/** Money to spend in the garage. */
	bank: number;
	owned: CarId[];
	car: CarId;
	/** True while each car is free to drive, to try them. */
	testMode: boolean;
	/** What the car wears on its roof. */
	topper?: TopperId;
	daily?: DailySave;
}

const KEY = 'crash-report/save-v2';

function fresh(): SaveData {
	return {
		tutorialDone: false,
		settings: { master: CONFIG.audio.master, sfx: CONFIG.audio.sfx, music: CONFIG.audio.music, shake: 1 },
		levels: {},
		bank: 0,
		owned: ['boomer'],
		car: 'boomer',
		testMode: CONFIG.garage.testMode,
	};
}

export function loadSave(): SaveData {
	const base = fresh();
	try {
		const text = localStorage.getItem(KEY);
		if (!text) return base;
		const data = JSON.parse(text) as Partial<SaveData>;
		return {
			tutorialDone: data.tutorialDone === true,
			settings: { ...base.settings, ...data.settings },
			levels: data.levels ?? {},
			bank: data.bank ?? base.bank,
			owned: data.owned ?? base.owned,
			car: data.car && data.car in CONFIG.cars ? data.car : base.car,
			testMode: data.testMode ?? base.testMode,
			topper: data.topper,
			daily: data.daily,
		};
	} catch {
		return base;
	}
}

export function storeSave(data: SaveData): void {
	try {
		localStorage.setItem(KEY, JSON.stringify(data));
	} catch {
		// Storage can be full or blocked. The game still runs, it only forgets.
	}
}

export function clearSave(): SaveData {
	try {
		localStorage.removeItem(KEY);
	} catch {
		// Nothing to do.
	}
	return fresh();
}

export function levelSave(data: SaveData, id: string, goalCount: number): LevelSave {
	let level = data.levels[id];
	if (!level) {
		level = { best: 0, bestChain: 0, goals: [], seedBest: 0 };
		data.levels[id] = level;
	}
	while (level.goals.length < goalCount) level.goals.push(false);
	return level;
}
