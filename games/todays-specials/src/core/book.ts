/**
 * Everything the device keeps. Each restaurant is a game of its own, with its name, crew,
 * paused session, Menu and chalkboard. The settings are shared by all of them.
 * Also the checks on saved data and backup files.
 */
import type { ChalkEntry, Past } from './chalk.ts';
import { writeChalk } from './chalk.ts';
import type { Card, Rng } from './deck.ts';
import { isCard } from './deck.ts';
import type { Canvas, Job, Session } from './session.ts';
import { JOB_KEYS, MAX_PLAYERS } from './session.ts';
import type { Stroke } from './strokes.ts';
import { isStroke } from './strokes.ts';

export interface Member {
	id: string;
	name: string;
	cls: Card | null;
	personality: Card | null;
	calling: Card | null;
	backstory: string;
}

/** A character card that nobody wrote on. The crew does not keep it. */
export const isBlankMember = (m: Member) => !m.name.trim() && !m.cls && !m.personality && !m.calling && !m.backstory.trim();

export interface Dish {
	/** The same id as its session. The drawing is stored under it. */
	id: string;
	name: string;
	date: string;
	restaurant: string;
	players: string[];
	job: Job;
	/** The names of the ingredients, one for each. A name can be empty. */
	ingredients: string[];
	cards: Card[];
	reaction: Card;
	reactionNote: string;
	canvas: Canvas;
}

export interface Settings {
	/** The crew flips real cards and taps the one they got. */
	ownDeck: boolean;
	/** Turns motion off. */
	calm: boolean;
}

/** What the screens work on: the open restaurant, with the settings. */
export interface SaveData {
	settings: Settings;
	deck: Card[];
	restaurant: { name: string; tagline: string };
	crew: Member[];
	session: Session | null;
	menu: Dish[];
	chalk: ChalkEntry[];
	history: Past[];
}

/** One restaurant. */
export type Place = Omit<SaveData, 'settings'> & { id: string };

export interface Store {
	v: 2;
	settings: Settings;
	/** The id of the restaurant that is open. */
	active: string;
	/** There is always at least one. */
	places: Place[];
}

export const MAX_PLACES = 8;

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const freshPlace = (id: string): Place => ({
	id,
	deck: [],
	restaurant: { name: '', tagline: '' },
	crew: [],
	session: null,
	menu: [],
	chalk: [],
	history: [],
});

export const freshStore = (id = newId()): Store => ({ v: 2, settings: { ownDeck: false, calm: false }, active: id, places: [freshPlace(id)] });

export const activePlace = (store: Store) => store.places.find((p) => p.id === store.active) ?? store.places[0];

export function viewOf(store: Store): SaveData {
	const { id: _id, ...place } = activePlace(store);
	return { ...place, settings: store.settings };
}

/** Puts a changed view back: the restaurant in its place, the settings for everyone. */
export function withView(store: Store, view: SaveData): Store {
	const { settings, ...place } = view;
	const { id } = activePlace(store);
	return { ...store, settings, places: store.places.map((p) => (p.id === id ? { ...place, id } : p)) };
}

/** Nothing was ever done here. */
export const isBlankPlace = (p: Place) =>
	!p.restaurant.name.trim() && !p.restaurant.tagline.trim() && !p.crew.length && !p.session && !p.history.length && !p.menu.length;

/** Opens a new restaurant and makes it the open one. At the limit, nothing changes. */
export const openPlace = (store: Store, id: string): Store =>
	store.places.length >= MAX_PLACES ? store : { ...store, active: id, places: [...store.places, freshPlace(id)] };

export const switchPlace = (store: Store, id: string): Store => (store.places.some((p) => p.id === id) ? { ...store, active: id } : store);

/** Restaurants that were opened and left empty are thrown away. One always remains. */
export function tidyPlaces(store: Store): Store {
	const used = store.places.filter((p) => !isBlankPlace(p));
	const places = used.length ? used : [activePlace(store)];
	if (places.length === store.places.length) return store;
	return { ...store, places, active: places.some((p) => p.id === store.active) ? store.active : places[0].id };
}

/** Closes a restaurant for good. Closing the last one leaves an empty one. */
export function closePlace(store: Store, id: string, freshId = newId()): Store {
	const left = store.places.filter((p) => p.id !== id);
	const places = left.length ? left : [freshPlace(freshId)];
	return { ...store, places, active: places.some((p) => p.id === store.active) ? store.active : places[0].id };
}

/** The drawings that these restaurants own, by session id. */
export const drawingIds = (places: Place[]) => places.flatMap((p) => [...p.menu.map((d) => d.id), ...(p.session ? [p.session.id] : [])]);

/** Ends a named session. It always adds a chalkboard entry; the Menu is the crew's choice. */
export function finishSession(data: SaveData, dishName: string, keep: boolean, now = new Date(), rng: Rng = Math.random) {
	const s = data.session;
	if (!s || s.step !== 'name' || !s.reaction || !s.canvas) return null;
	const name = dishName.trim() || 'The Unnamed Dish';
	const date = now.toISOString();
	const dish: Dish = {
		id: s.id,
		name,
		date,
		restaurant: data.restaurant.name,
		players: s.players,
		job: s.job,
		ingredients: s.explore.found.map((n) => n.trim()),
		cards: s.cook.cards,
		reaction: s.reaction,
		reactionNote: s.reactionNote,
		canvas: s.canvas,
	};
	const history = [...data.history, { client: s.job.notes.client, place: s.job.notes.location, dish: name }];
	const entry = writeChalk(history, data.restaurant.name, date, rng);
	const next: SaveData = {
		...data,
		session: null,
		history,
		chalk: [...data.chalk, entry],
		menu: keep ? [dish, ...data.menu] : data.menu,
	};
	return { data: next, dish, entry };
}

/* ---------------------------------------------------------------- checks */

type Loose = Record<string, unknown>;
const isObject = (x: unknown): x is Loose => !!x && typeof x === 'object' && !Array.isArray(x);
const isText = (x: unknown): x is string => typeof x === 'string';
const isTexts = (x: unknown): x is string[] => Array.isArray(x) && x.every(isText);
const cardOrNull = (x: unknown) => x === null || isCard(x);
const listOf = <T>(x: unknown, ok: (item: unknown) => boolean): T[] => (Array.isArray(x) ? (x.filter(ok) as T[]) : []);

const isJob = (x: unknown) =>
	isObject(x) &&
	isObject(x.cards) &&
	Object.entries(x.cards).every(([k, c]) => (JOB_KEYS as readonly string[]).includes(k) && isCard(c)) &&
	isObject(x.notes) &&
	isText(x.notes.client) &&
	isText(x.notes.event) &&
	isText(x.notes.location);

const isMember = (x: unknown) =>
	isObject(x) && isText(x.id) && isText(x.name) && isText(x.backstory) && cardOrNull(x.cls) && cardOrNull(x.personality) && cardOrNull(x.calling);

const isDish = (x: unknown) =>
	isObject(x) &&
	isText(x.id) &&
	isText(x.name) &&
	isText(x.date) &&
	isText(x.restaurant) &&
	isTexts(x.players) &&
	isJob(x.job) &&
	JOB_KEYS.every((k) => isCard((x.job as Job).cards[k])) &&
	isTexts(x.ingredients) &&
	Array.isArray(x.cards) &&
	x.cards.every(isCard) &&
	isCard(x.reaction) &&
	isText(x.reactionNote) &&
	(x.canvas === 'screen' || x.canvas === 'paper');

const STEPS = ['job', 'explore', 'prep', 'cook', 'present', 'name'];

const isSession = (x: unknown) =>
	isObject(x) &&
	isText(x.id) &&
	isText(x.started) &&
	isTexts(x.players) &&
	x.players.length > 0 &&
	STEPS.includes(x.step as string) &&
	isJob(x.job) &&
	isObject(x.explore) &&
	Number.isInteger(x.explore.used) &&
	isTexts(x.explore.found) &&
	cardOrNull(x.explore.current) &&
	(x.canvas === null || x.canvas === 'screen' || x.canvas === 'paper') &&
	isObject(x.cook) &&
	Number.isInteger(x.cook.done) &&
	cardOrNull(x.cook.current) &&
	Array.isArray(x.cook.cards) &&
	x.cook.cards.every(isCard) &&
	cardOrNull(x.reaction) &&
	isText(x.reactionNote);

const isChalk = (x: unknown) =>
	isObject(x) && Number.isInteger(x.n) && ['special', 'name', 'warning', 'code'].includes(x.kind as string) && isText(x.text) && isText(x.date);

const isPast = (x: unknown) => isObject(x) && isText(x.client) && isText(x.place) && isText(x.dish);

/** One restaurant from saved data. Broken parts are dropped. */
function readPlace(raw: unknown): Place | null {
	if (!isObject(raw) || !isText(raw.id)) return null;
	const restaurant = isObject(raw.restaurant) ? raw.restaurant : {};
	return {
		id: raw.id,
		deck: listOf<Card>(raw.deck, isCard),
		restaurant: {
			name: isText(restaurant.name) ? restaurant.name : '',
			tagline: isText(restaurant.tagline) ? restaurant.tagline : '',
		},
		crew: listOf<Member>(raw.crew, isMember).slice(0, MAX_PLAYERS),
		session: isSession(raw.session) ? (raw.session as Session) : null,
		menu: listOf(raw.menu, isDish),
		chalk: listOf(raw.chalk, isChalk),
		history: listOf(raw.history, isPast),
	};
}

/** Reads saved data. Another version returns null (no migration). */
export function readStore(raw: unknown): Store | null {
	if (!isObject(raw) || raw.v !== 2) return null;
	const settings = isObject(raw.settings) ? raw.settings : {};
	const read = (Array.isArray(raw.places) ? raw.places : []).map(readPlace).filter((p) => p !== null);
	// Two restaurants can't share an id.
	const places = read.filter((p, i) => read.findIndex((q) => q.id === p.id) === i).slice(0, MAX_PLACES);
	const base = freshStore();
	return {
		v: 2,
		settings: { ownDeck: settings.ownDeck === true, calm: settings.calm === true },
		active: places.some((p) => p.id === raw.active) ? (raw.active as string) : (places[0]?.id ?? base.active),
		places: places.length ? places : base.places,
	};
}

export interface Backup {
	app: 'todays-specials';
	v: 2;
	save: Store;
	/** Screen drawings, by session id. */
	drawings: Record<string, Stroke[]>;
}

export const makeBackup = (save: Store, drawings: Record<string, Stroke[]>): Backup => ({ app: 'todays-specials', v: 2, save, drawings });

/** Reads a backup file. Throws a message the player can act on. */
export function readBackup(text: string): Backup {
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		throw new Error('That file is not a backup. It could not be read.');
	}
	if (!isObject(raw) || raw.app !== 'todays-specials') throw new Error("That file is not a Today's Specials backup.");
	const save = readStore(raw.save);
	if (!save) throw new Error('That backup comes from a different version.');
	const drawings: Record<string, Stroke[]> = {};
	if (isObject(raw.drawings)) for (const [id, strokes] of Object.entries(raw.drawings)) drawings[id] = listOf<Stroke>(strokes, isStroke);
	return makeBackup(save, drawings);
}
