// The farm animals, and the way from an animal to what it gives.
import animalJson from '../data/animals.json' with { type: 'json' };
import { getItems, itemById } from './data.ts';
import { push } from './groups.ts';
import { waysToSell } from './goods.ts';
import type { Way } from './goods.ts';
import type { Skills } from './skills.ts';
import type { Animal, Item, ItemId } from './types.ts';

export const animals = animalJson as Animal[];
export const animalById = new Map(animals.map((animal) => [animal.id, animal]));

const giversOf = new Map<ItemId, Animal[]>();
for (const animal of animals) for (const id of animal.gives) push(giversOf, id, animal);

/** Wool comes from a Rabbit and from a Sheep. */
export const animalsGiving = (item: Item): Animal[] => giversOf.get(item.id) ?? [];

export const thingsFrom = (animal: Animal): Item[] => getItems(animal.gives);

export const eggOf = ({ hatchesFrom }: Animal): Item | undefined => (hatchesFrom ? itemById.get(hatchesFrom) : undefined);

/** One thing that an animal gives: its own price, and the best thing to make from it. */
export type Produce = { item: Item; gold: number; best?: Way; ways: Way[]; isForFriends: boolean };

export function produceOf(animal: Animal, skills: Skills): Produce[] {
	return thingsFrom(animal).map((item) => {
		const ways = waysToSell(item, skills);
		const gold = ways.find((way) => way.item === item)?.gold ?? item.sellPrice ?? 0;
		return { item, gold, ways, best: ways.find((way) => way.item !== item), isForFriends: animal.needsFriendship.includes(item.id) };
	});
}

/** What a grown animal brings in on a day, when you make the best thing from what it usually gives. */
export function goldPerDay(animal: Animal, skills: Skills): number {
	const usual = produceOf(animal, skills).find(({ isForFriends }) => !isForFriends)!;
	return Math.round(Math.max(usual.gold, usual.best?.each ?? 0) / animal.givesEvery);
}
