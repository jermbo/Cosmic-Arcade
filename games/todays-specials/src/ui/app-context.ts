/** What every screen can reach: the save, the way around and the open sheets. */
import { createContext, useContext } from 'react';
import { newId } from '../core/book.ts';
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

export interface AppValue {
	/** The open restaurant, with the settings. */
	data: SaveData;
	/** Every restaurant on the device. */
	saved: Store;
	setStore: (fn: (s: Store) => Store) => void;
	update: (fn: (d: SaveData) => SaveData) => void;
	/** Changes the session in progress. Does nothing when there is none. */
	updateSession: (fn: (s: Session) => Session) => void;
	go: (screen: Screen) => void;
	back: () => void;
	/** An open sheet registers here, so the back button closes it first. */
	addSheet: (close: () => void) => () => void;
}

export const AppContext = createContext<AppValue | null>(null);

export function useApp() {
	const value = useContext(AppContext);
	if (!value) throw new Error('No app context');
	return value;
}

export { newId };

export const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
