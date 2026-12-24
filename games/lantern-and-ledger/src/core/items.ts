/** Everything that can be found and sold. Tune values here. */
import type { Random } from '../sculpt/random.ts';

export type Tag = 'shiny' | 'sturdy' | 'old' | 'light' | 'remedy';

export interface Item {
	name: string;
	/** A fair price, in coins. */
	value: number;
	tags: readonly Tag[];
	/** How deep in the ruin it lies: 0 is common, 2 is behind secret walls. */
	rarity: 0 | 1 | 2;
}

export const ITEMS = {
	tincture: { name: 'Tincture of rue', value: 16, tags: ['remedy'], rarity: 0 },
	honey: { name: 'Jar of grave honey', value: 18, tags: ['remedy', 'old'], rarity: 0 },
	goblet: { name: 'Brass goblet', value: 22, tags: ['shiny'], rarity: 0 },
	lamp: { name: 'Pilgrim’s lamp', value: 25, tags: ['light', 'shiny'], rarity: 0 },
	scrolls: { name: 'Sealed scrolls', value: 28, tags: ['old'], rarity: 0 },
	graveLight: { name: 'Grave lantern', value: 34, tags: ['light', 'sturdy'], rarity: 1 },
	histories: { name: 'Bound histories', value: 38, tags: ['old'], rarity: 1 },
	helm: { name: 'Watchman’s helm', value: 44, tags: ['sturdy'], rarity: 1 },
	sword: { name: 'Oathsworn sword', value: 54, tags: ['sturdy', 'old'], rarity: 1 },
	casket: { name: 'Sealed casket', value: 62, tags: ['shiny', 'old'], rarity: 2 },
	shield: { name: 'Red heater shield', value: 68, tags: ['sturdy', 'shiny'], rarity: 2 },
} as const satisfies Record<string, Item>;

export type ItemId = keyof typeof ITEMS;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

export const itemOf = (id: ItemId): Item => ITEMS[id];

/** The words a customer uses, and the words on the item's label. */
export const TAG_NAMES: Record<Tag, string> = { shiny: 'shiny', sturdy: 'sturdy', old: 'old', light: 'a light', remedy: 'a remedy' };

export function findItem(random: Random, luckiest: number): ItemId {
	return random.pick(ITEM_IDS.filter((id) => ITEMS[id].rarity <= luckiest && ITEMS[id].rarity >= luckiest - 1));
}
