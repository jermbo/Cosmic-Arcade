// localStorage, with no crash when it is full or closed.
import { designKey, readDesign, readSettings, SETTINGS_KEY, writeDesign, writeSettings } from '../engine/save.ts';
import type { Design, Settings } from '../engine/save.ts';

function read(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

function write(key: string, text: string): boolean {
	try {
		localStorage.setItem(key, text);
		return true;
	} catch {
		return false;
	}
}

export const loadSettings = (): Settings => readSettings(read(SETTINGS_KEY));
export const saveSettings = (settings: Settings): boolean => write(SETTINGS_KEY, writeSettings(settings));
export const loadDesign = (id: string): Design | null => readDesign(read(designKey(id)));
export const saveDesign = (design: Design): boolean => write(designKey(design.id), writeDesign(design));

export function removeDesign(id: string) {
	try {
		localStorage.removeItem(designKey(id));
	} catch {
		// Nothing was saved, so there is nothing to remove.
	}
}

/** Asks the browser not to clear the designs when the phone runs low on space. */
export async function keepStorage() {
	if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
}
