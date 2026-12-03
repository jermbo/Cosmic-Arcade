// The browser store. A private window can refuse it, and the game still plays.

export const STORE_KEYS = {
	save: 'merge-conflict-save',
	records: 'merge-conflict-records',
	settings: 'merge-conflict-settings',
} as const;

export function readStored(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		// No store here, so there is nothing to read.
		return null;
	}
}

export function writeStored(key: string, value: string): void {
	try {
		localStorage.setItem(key, value);
	} catch {
		// A full or closed store only costs the save.
	}
}

export function removeStored(key: string): void {
	try {
		localStorage.removeItem(key);
	} catch {
		// Nothing was stored.
	}
}
