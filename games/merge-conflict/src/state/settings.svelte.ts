import { batterySaver, onBatterySaver, setBatterySaver } from '@arcade/app-life';
import { readStored, STORE_KEYS, writeStored } from './storage.ts';

const SETTINGS_VERSION = 1;

export interface Settings {
	version: number;
	/** Each level is from 0 to 1. */
	volume: number;
	effects: number;
	music: number;
	muted: boolean;
	scanlines: boolean;
	calm: boolean;
}

function defaults(): Settings {
	const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
	return { version: SETTINGS_VERSION, volume: 0.7, effects: 0.8, music: 0.5, muted: false, scanlines: true, calm };
}

function load(): Settings {
	try {
		const stored = JSON.parse(readStored(STORE_KEYS.settings) ?? 'null');
		if (stored?.version === SETTINGS_VERSION) return { ...defaults(), ...stored };
	} catch {
		// A broken text gives the normal settings.
	}
	return defaults();
}

class SettingsStore {
	current = $state(load());
	/** Battery saver is one setting for the whole arcade. app-life keeps it, not this store. */
	batterySaver = $state(batterySaver());

	constructor() {
		// Another game tab can change it too.
		onBatterySaver((on) => (this.batterySaver = on));
	}

	changeBatterySaver(on: boolean): void {
		setBatterySaver(on);
	}

	change(patch: Partial<Settings>): void {
		Object.assign(this.current, patch);
		writeStored(STORE_KEYS.settings, JSON.stringify(this.current));
	}

	reset(): void {
		this.change(defaults());
	}
}

export const settings = new SettingsStore();
