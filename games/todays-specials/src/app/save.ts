/** Everything but the drawings, in one localStorage entry. */
import type { Store } from '../core/book.ts';
import { freshStore, readStore, tidyPlaces } from '../core/book.ts';

const KEY = 'todays-specials:v2';

/** Loads the save. A save of another version starts fresh (no migration). */
export function load(): Store {
	try {
		const raw = localStorage.getItem(KEY);
		const saved = raw && readStore(JSON.parse(raw));
		return saved ? tidyPlaces(saved) : freshStore();
	} catch {
		return freshStore();
	}
}

/** Writes at once: a table device can be locked or closed at any moment. */
export function store(data: Store) {
	try {
		localStorage.setItem(KEY, JSON.stringify(data));
	} catch {
		// Storage can be full or blocked (private mode). The helper still works.
	}
}
