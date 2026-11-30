/** Everything but the drawings, in one localStorage entry. */
import type { SaveData } from '../core/book.ts';
import { freshSave, readSave } from '../core/book.ts';

const KEY = 'todays-specials:v1';

/** Loads the save. A save of another version starts fresh (no migration). */
export function load(): SaveData {
	try {
		const raw = localStorage.getItem(KEY);
		return (raw && readSave(JSON.parse(raw))) || freshSave();
	} catch {
		return freshSave();
	}
}

/** Writes at once: a table device can be locked or closed at any moment. */
export function store(data: SaveData) {
	try {
		localStorage.setItem(KEY, JSON.stringify(data));
	} catch {
		// Storage can be full or blocked (private mode). The helper still works.
	}
}
