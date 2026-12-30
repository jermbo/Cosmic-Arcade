// The farm animals, and the way from an animal to what it gives.
import animalJson from '../data/animals.json' with { type: 'json' };
import { getItems, itemById } from './data.ts';
import { push } from './groups.ts';
import type { Animal, Item, ItemId } from './types.ts';

export const animals = animalJson as Animal[];
export const animalById = new Map(animals.map((animal) => [animal.id, animal]));

const giversOf = new Map<ItemId, Animal[]>();
for (const animal of animals) for (const id of animal.gives) push(giversOf, id, animal);

/** Wool comes from a Rabbit and from a Sheep. */
export const animalsGiving = (item: Item): Animal[] => giversOf.get(item.id) ?? [];

export const thingsFrom = (animal: Animal): Item[] => getItems(animal.gives);

export const eggOf = ({ hatchesFrom }: Animal): Item | undefined => (hatchesFrom ? itemById.get(hatchesFrom) : undefined);
