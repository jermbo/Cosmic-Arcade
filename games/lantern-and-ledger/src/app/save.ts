/** Keeps the shop, the settings and the hints you have already seen in this browser. */
import type { Ledger } from '../core/ledger.ts';
import type { HintId } from './hints.ts';

const KEY = 'lantern-and-ledger:v1';

export interface Settings {
	/** From 0 to 100. */
	sound: number;
	music: number;
	/** Opening a folding phone in the ruin asks before it takes you home. */
	asksBeforeHome: boolean;
}

export interface Save {
	ledger?: Ledger;
	settings: Settings;
	seenHints: HintId[];
}

const fresh = (): Save => ({ settings: { sound: 80, music: 60, asksBeforeHome: true }, seenHints: [] });

export function readSave(): Save {
	try {
		const text = localStorage.getItem(KEY);
		if (!text) return fresh();
		const kept = JSON.parse(text) as Partial<Save>;
		return { ...fresh(), ...kept, settings: { ...fresh().settings, ...kept.settings } };
	} catch {
		return fresh();
	}
}

export function writeSave(save: Save) {
	try {
		localStorage.setItem(KEY, JSON.stringify(save));
	} catch {
		// Storage can be full or blocked. The game still plays, it only forgets.
	}
}
