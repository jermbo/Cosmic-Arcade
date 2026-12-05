/** What every screen can reach: the save, the way around and the open sheets. */
import { deleteDrawing } from '../app/drawings.ts';
import { load, store } from '../app/save.ts';
import { activePlace, isBlankPlace, newId, openPlace, tidyPlaces, viewOf, withView } from '../core/book.ts';
import type { Dish, SaveData, Store } from '../core/book.ts';
import type { ChalkEntry } from '../core/chalk.ts';
import type { Session } from '../core/session.ts';

export type Screen =
	/** The front door: the list of restaurants, or the only restaurant. */
	| { name: 'title' }
	/** The open restaurant. */
	| { name: 'home' }
	| { name: 'restaurant' }
	| { name: 'crew' }
	| { name: 'start' }
	| { name: 'session' }
	| { name: 'done'; dish: Dish; entry: ChalkEntry; kept: boolean }
	| { name: 'menu' }
	| { name: 'dish'; id: string }
	| { name: 'chalk' }
	| { name: 'rules' }
	| { name: 'chapter'; id: string }
	| { name: 'settings' };

// The save is replaced whole on every change, never changed in place.
let saved = $state.raw<Store>(load());
let screen = $state.raw<Screen>({ name: 'title' });
const data = $derived(viewOf(saved));
/** Where Back leads from the rules and the settings: the front door or the restaurant. */
let base: 'title' | 'home' = 'title';
let sheets: (() => void)[] = [];

// Several changes can follow each other in one tap, so each works on the newest data.
function setStore(fn: (s: Store) => Store) {
	const next = fn(saved);
	store(next);
	saved = next;
}

function update(fn: (d: SaveData) => SaveData) {
	setStore((s) => withView(s, fn(viewOf(s))));
}

/** Changes the session in progress. Does nothing when there is none. */
function updateSession(fn: (s: Session) => Session) {
	update((d) => (d.session ? { ...d, session: fn(d.session) } : d));
}

function go(next: Screen) {
	if (next.name === 'title' || next.name === 'home') base = next.name;
	// A restaurant that was opened and left empty goes away at the front door.
	if (next.name === 'title') setStore(tidyPlaces);
	screen = next;
	window.scrollTo(0, 0);
}

function back() {
	const sheet = sheets.at(-1);
	if (sheet) return sheet();
	const s = screen;
	if (s.name === 'title') return;
	if (s.name === 'done' && !s.kept) void deleteDrawing(s.dish.id);
	if (s.name === 'dish') return go({ name: 'menu' });
	if (s.name === 'chapter') return go({ name: 'rules' });
	if (s.name === 'home') return go({ name: 'title' });
	// Rules and settings open from the front door or a restaurant, and go back there.
	if (s.name === 'rules' || s.name === 'settings') return go({ name: base });
	// A restaurant's rooms lead to its home. One that is still empty leads to the front door.
	go({ name: isBlankPlace(activePlace(saved)) ? 'title' : 'home' });
}

/** An open sheet registers here, so the back button closes it first. */
function addSheet(close: () => void) {
	sheets.push(close);
	return () => {
		sheets = sheets.filter((c) => c !== close);
	};
}

export const app = {
	/** The open restaurant, with the settings. */
	get data() {
		return data;
	},
	/** Every restaurant on the device. */
	get saved() {
		return saved;
	},
	get screen() {
		return screen;
	},
	/** True while a sheet is open. */
	get sheetOpen() {
		return sheets.length > 0;
	},
	setStore,
	update,
	updateSession,
	go,
	back,
	addSheet,
};

/** Opens a new restaurant and starts its Session 0. */
export function openNew() {
	// By way of the front door, so Back leads there from the new restaurant.
	go({ name: 'title' });
	setStore((s) => openPlace(s, newId()));
	go({ name: 'restaurant' });
}

export { newId };

export const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
