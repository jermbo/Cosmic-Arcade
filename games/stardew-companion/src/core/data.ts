// The game data, ready to look things up in both directions.
import about from '../data/about.json' with { type: 'json' };
import bundleJson from '../data/bundles.json' with { type: 'json' };
import festivalJson from '../data/festivals.json' with { type: 'json' };
import itemJson from '../data/items.json' with { type: 'json' };
import jojaJson from '../data/joja.json' with { type: 'json' };
import universalJson from '../data/universal-gifts.json' with { type: 'json' };
import villagerJson from '../data/villagers.json' with { type: 'json' };
import type { BundleData, Festival, Item, ItemId, JojaData, Season, UniversalGifts, Villager, VillagerId } from './types.ts';

export const DATA_READ_ON = about.readOn;
export const items = itemJson as unknown as Item[];
export const villagers = villagerJson as unknown as Villager[];
export const universalGifts = universalJson as UniversalGifts;
export const bundleData = bundleJson as unknown as BundleData;
export const festivals = festivalJson as unknown as Festival[];
export const joja = jojaJson as JojaData;

export const itemById = new Map(items.map((item) => [item.id, item]));
export const villagerById = new Map(villagers.map((villager) => [villager.id, villager]));

export type Fans = {
	loves: Villager[];
	likes: Villager[];
	/** Set when almost everyone loves or likes the item. */
	universal: 'loves' | 'likes' | null;
	/** For a universal gift: the villagers who do not love or like it. */
	not: Villager[];
};

const universalLoves = new Set(universalGifts.loves);
const universalLikes = new Set(universalGifts.likes);
const loversOf = groupVillagers((villager) => villager.loves);
const likersOf = groupVillagers((villager) => villager.likes);
const exceptionsOf = groupVillagers((villager) => villager.exceptions);

/** The items that need this item in their recipe. */
const recipesWith = new Map<ItemId, Item[]>();
for (const item of items) for (const { item: id } of item.ingredients ?? []) push(recipesWith, id, item);

export function fansOf(id: ItemId): Fans {
	const universal = universalLoves.has(id) ? 'loves' : universalLikes.has(id) ? 'likes' : null;
	return { loves: loversOf.get(id) ?? [], likes: likersOf.get(id) ?? [], universal, not: exceptionsOf.get(id) ?? [] };
}

export function recipesUsing(id: ItemId): Item[] {
	return recipesWith.get(id) ?? [];
}

export function getItems(ids: ItemId[]): Item[] {
	return ids.flatMap((id) => itemById.get(id) ?? []);
}

/** The universal gifts that this villager follows. */
export function universalGiftsFor(villager: Villager): { loves: Item[]; likes: Item[] } {
	const isKept = (id: ItemId) => !villager.exceptions.includes(id) && !villager.loves.includes(id);
	return { loves: getItems(universalGifts.loves.filter(isKept)), likes: getItems(universalGifts.likes.filter(isKept)) };
}

export const festivalsIn = (season: Season) => festivals.filter((festival) => festival.season === season);

export function birthdaysIn(season: Season): { villager: Villager; day: number }[] {
	return villagers
		.flatMap((villager) => (villager.birthday?.season === season ? [{ villager, day: villager.birthday.day }] : []))
		.sort((a, b) => a.day - b.day);
}

/** An item with no season on the wiki, such as a bar or an animal product, has no season limit. */
export function isInSeason(item: Item, season: Season): boolean {
	return !item.seasons || item.seasons.includes(season);
}

export function wikiUrl(title: string): string {
	return `https://stardewvalleywiki.com/${encodeURIComponent(title.replaceAll(' ', '_'))}`;
}

function groupVillagers(idsOf: (villager: Villager) => ItemId[]): Map<ItemId, Villager[]> {
	const groups = new Map<VillagerId, Villager[]>();
	for (const villager of villagers) for (const id of idsOf(villager)) push(groups, id, villager);
	return groups;
}

function push<Key, Value>(groups: Map<Key, Value[]>, key: Key, value: Value) {
	const group = groups.get(key);
	if (group) group.push(value);
	else groups.set(key, [value]);
}
