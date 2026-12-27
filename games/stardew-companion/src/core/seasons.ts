// What you can get in a season, and what is gone after it.
import { birthdaysIn, getItems, itemById, items } from './data.ts';
import { farmBundles, farmTasks, isOpen, needsFor } from './farm.ts';
import type { Farm, Need } from './farm.ts';
import { SEASON_NOTES } from './season-notes.ts';
import { SEASONS } from './types.ts';
import type { Item, Season, Villager } from './types.ts';

export const DAYS_IN_SEASON = 28;

/** `now` is what makes this season different. `always` is there all year. */
export type InSeason = { now: Item[]; always: Item[] };

const noteOf = (item: Item) => (item.seasonNote ? SEASON_NOTES[item.seasonNote] : undefined);
const nextOf = (season: Season, steps = 1): Season => SEASONS[(SEASONS.indexOf(season) + steps) % SEASONS.length];

/** What is special about this item in this season, such as "Only with a Rain Totem". */
export const specialIn = (item: Item, season: Season): string | undefined => noteOf(item)?.special[season];

/** False for an item that is the same all year, or that the wiki gives no season for. */
export function hasSeasons(item: Item): boolean {
	return item.seasons !== null && (item.seasons.length < SEASONS.length || Object.keys(noteOf(item)?.special ?? {}).length > 0);
}

const isIn = (item: Item, season: Season) => item.seasons?.includes(season) ?? false;
const byName = (a: Item, b: Item) => a.name.localeCompare(b.name);

function split(all: Item[], season: Season): InSeason {
	const here = all.filter((item) => isIn(item, season)).sort(byName);
	return { now: here.filter(hasSeasons), always: here.filter((item) => !hasSeasons(item)) };
}

export type YearPart = { season: Season; isIn: boolean; special?: string };

/** The four seasons of an item. A season with only a special way to get it counts too. */
export function yearOf(item: Item): YearPart[] {
	return SEASONS.map((season) => {
		const special = specialIn(item, season);
		return { season, isIn: isIn(item, season) || special !== undefined, special };
	});
}

/** The fish for a rod. The wiki gives those a time. Shells and crab pots have none. */
export const isRodFish = (item: Item): boolean => item.kind === 'Fish' && Boolean(item.catch?.time);
const rodFish = items.filter(isRodFish);

export const fishIn = (season: Season): InSeason => split(rodFish, season);

export type SkyNeed = 'rain' | 'sun' | 'unknown' | null;

/** null: any weather is fine. */
export function skyFor(fish: Item): SkyNeed {
	const weather = fish.catch?.weather;
	if (!weather) return 'unknown';
	if (weather.startsWith('Rain')) return 'rain';
	return weather.startsWith('Sun') ? 'sun' : null;
}

const WILD_KINDS = ['Forage', 'Mushroom'];
const wildFood = items.filter((item) => !isRodFish(item) && (WILD_KINDS.includes(item.kind) || /Foraging/.test(item.source ?? '')) && item.seasons && (!item.seed || noteOf(item)?.wild));

export function wildIn(season: Season): InSeason {
	return split(wildFood.filter((item) => noteOf(item)?.wild?.includes(season) ?? true), season);
}

/** `lastDay` is the last day to plant it and still harvest: null when it is too slow for the time that is left, "any" when it grows on into the next season. */
export type Plant = { item: Item; days: number | null; lastDay: number | 'any' | null };

const isTree = (item: Item) => item.id.endsWith('-sapling');
const seeds = items.filter((item) => (item.kind === 'Seed' || item.seed === item.id) && item.seasons && item.seasons.length < SEASONS.length);

/** Crops, the most urgent first. A fruit tree has no last day: the season is when it gives fruit. */
export function plantsIn(season: Season): { crops: Plant[]; trees: Item[] } {
	const here = seeds.filter((item) => isIn(item, season)).sort(byName);
	const crops = here.filter((item) => !isTree(item)).map((item) => ({ item, ...plantingTime(item, season) }));
	return { crops: crops.sort((a, b) => urgency(a) - urgency(b)), trees: here.filter(isTree) };
}

function plantingTime(item: Item, season: Season): Omit<Plant, 'item'> {
	const days = Number(item.growth?.match(/^\d+/)?.[0]) || null;
	if (days === null) return { days, lastDay: 'any' };
	const last = seasonsLeft(item, season) * DAYS_IN_SEASON - days;
	return { days, lastDay: last < 1 ? null : last >= DAYS_IN_SEASON ? 'any' : last };
}

/** How many seasons in a row the plant lives, from this one on. In winter the year ends. */
function seasonsLeft(item: Item, season: Season): number {
	const rest = SEASONS.slice(SEASONS.indexOf(season));
	const end = rest.findIndex((other) => !isIn(item, other));
	return end === -1 ? rest.length : end;
}

const urgency = ({ lastDay }: Plant) => (lastDay === null ? DAYS_IN_SEASON + 2 : lastDay === 'any' ? DAYS_IN_SEASON + 1 : lastDay);

export type Wanted = { item: Item; needs: Need[] };

/** What the bundles of a farm still need, of the items that have seasons. */
function wantedItems(farm: Farm | null): Wanted[] {
	if (!farm || farm.route === 'joja') return [];
	const ids = new Set(farmBundles(farm).flatMap((bundle) => farmTasks(farm, bundle).map((task) => task.item)));
	return [...ids].flatMap((id) => {
		const item = itemById.get(id);
		const needs = needsFor(farm, id).filter(isOpen);
		return item && hasSeasons(item) && needs.length > 0 ? [{ item, needs }] : [];
	});
}

export function wantedIn(farm: Farm | null, season: Season): Wanted[] {
	return wantedItems(farm)
		.filter(({ item }) => isIn(item, season))
		.sort((a, b) => byName(a.item, b.item));
}

/** `then` is the special way to get it next season. Without it, the item is gone until `back`. */
export type Leaving = Wanted & { then?: string; back: Season };

/** The fish, and what your bundles still need, that is gone or harder to get next season. What you need comes first. */
export function leavingAfter(farm: Farm | null, season: Season): Leaving[] {
	const wanted = wantedIn(farm, season);
	const known = new Set(wanted.map(({ item }) => item.id));
	const others = fishIn(season).now.filter((item) => !known.has(item.id)).map((item) => ({ item, needs: [] }));
	const next = nextOf(season);
	return [...wanted, ...others]
		.filter(({ item }) => !specialIn(item, season) && (!isIn(item, next) || specialIn(item, next)))
		.map((entry) => ({ ...entry, then: specialIn(entry.item, next), back: backAfter(entry.item, season) }));
}

/** The next season when the item is there in the normal way. */
export function backAfter(item: Item, season: Season): Season {
	return [1, 2, 3].map((steps) => nextOf(season, steps)).find((other) => isIn(item, other) && !specialIn(item, other)) ?? season;
}

/** `now` are the loved gifts of this season. `anytime` are the ones with no season. */
export type Birthday = { villager: Villager; day: number; now: Item[]; anytime: Item[] };

export function giftsIn(season: Season): Birthday[] {
	return birthdaysIn(season).map(({ villager, day }) => {
		const loved = getItems(villager.loves);
		return { villager, day, now: loved.filter((item) => hasSeasons(item) && isIn(item, season)), anytime: loved.filter((item) => !hasSeasons(item)) };
	});
}
