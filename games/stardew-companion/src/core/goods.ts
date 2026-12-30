// What a plant is worth: as it is, and as each thing that a machine makes from it.
import { items } from './data.ts';
import { priceWith } from './skills.ts';
import type { Skills } from './skills.ts';
import type { Item } from './types.ts';

/** One way to sell a plant. `item` is what you sell: the plant itself, or a good from `needs` plants. `gold` is for the whole batch, and `each` is for one plant. */
export type Way = { item: Item; needs: number; gold: number; each: number };

const machineGoods = items.filter((item) => item.machine);

/** A bee takes nothing from the flower, so honey is not a way to sell it. */
const isHoney = (good: Item) => good.machine === 'bee-house';

/** Every way to sell this plant, the most gold first. Empty for an item that no machine takes as a plant. */
export function waysToSell(plant: Item, skills: Skills): Way[] {
	if (plant.sellPrice === null || (!plant.group && !plant.seed)) return [];
	const gold = priceWith(plant.sellPrice, plant.bonus, skills);
	const asItIs: Way = { item: plant, needs: 1, gold, each: gold };
	const goods = machineGoods.filter((good) => !isHoney(good)).flatMap((good) => wayTo(good, plant, skills) ?? []);
	return [asItIs, ...goods].sort((a, b) => b.each - a.each);
}

/** The honey of a Bee House next to this flower. */
export function honeyFrom(plant: Item, skills: Skills): Way | undefined {
	return machineGoods.filter(isHoney).flatMap((good) => wayTo(good, plant, skills) ?? [])[0];
}

export type Source = { plant: Item; way: Way };

/** Every plant that this good can be made from, the most gold first. Only for a good that takes any plant of a group. */
export function plantsFor(good: Item, skills: Skills): Source[] {
	if (!good.madeFromAny) return [];
	return items
		.flatMap((plant) => {
			const way = wayTo(good, plant, skills);
			return way ? [{ plant, way }] : [];
		})
		.sort((a, b) => b.way.gold - a.way.gold);
}

/** Null when the machine does not take this plant, or when the good has no price. */
function wayTo(good: Item, plant: Item, skills: Skills): Way | null {
	const needs = countNeeded(good, plant);
	const base = priceOfGood(good, plant);
	if (!needs || base === null) return null;
	const gold = priceWith(base, good.bonus, skills);
	return { item: good, needs, gold, each: gold / needs };
}

/** How many of this plant the good needs, when it needs nothing else. */
function countNeeded({ madeFromAny, ingredients, oneOf }: Item, plant: Item): number | undefined {
	if (madeFromAny) return madeFromAny.group === plant.group && !madeFromAny.except?.includes(plant.id) ? madeFromAny.count : undefined;
	const choices = oneOf ?? (ingredients?.length === 1 ? ingredients : []);
	return choices.find(({ item }) => item === plant.id)?.count;
}

function priceOfGood({ pricing, sellPrice, yields = 1 }: Item, plant: Item): number | null {
	if (pricing) return plant.sellPrice === null ? null : Math.floor(plant.sellPrice * pricing.times) + pricing.plus;
	return sellPrice === null ? null : sellPrice * yields;
}
