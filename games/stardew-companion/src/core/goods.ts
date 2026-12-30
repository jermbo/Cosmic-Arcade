// What a thing is worth: as it is, and as each good that a machine makes from it.
import { itemById, items } from './data.ts';
import { priceWith } from './skills.ts';
import type { Skills } from './skills.ts';
import type { Choice, Item, Quality } from './types.ts';

/**
 * One way to sell a thing. `item` is what you sell: the thing itself, or a good that needs `needs` of it.
 * `gold` is for everything that the machine gives, and `each` is for one of the thing that goes in.
 */
export type Way = { item: Item; needs: number; makes: number; quality?: Quality; fuel?: Item; gold: number; each: number };

/** What the star of a good does to its price. */
const QUALITY_PERCENT: Record<Quality, number> = { silver: 125, gold: 150, iridium: 200 };

const machineGoods = items.filter((item) => item.machine);
const [honey, roe, agedRoe, caviar] = ['honey', 'roe', 'aged-roe', 'caviar'].map((id) => itemById.get(id)!);
/** The roe of this fish becomes Caviar. All other roe becomes Aged Roe. */
const CAVIAR_FISH = 'sturgeon';

/** Every way to sell this thing, the most gold first. Empty when there is nothing to choose and no skill changes the price. */
export function waysToSell(thing: Item, skills: Skills): Way[] {
	if (thing.sellPrice === null) return [];
	const gold = priceWith(thing.sellPrice, thing.bonuses, skills);
	const asItIs: Way = { item: thing, needs: 1, makes: 1, gold, each: gold };
	const goods = machineGoods.filter((good) => good !== honey).flatMap((good) => wayTo(good, thing, skills) ?? []);
	const isWorthShowing = goods.length > 0 || thing.bonuses || thing.seed;
	return isWorthShowing ? [asItIs, ...goods].sort((a, b) => b.each - a.each) : [];
}

/** The honey of a Bee House next to this flower. The player keeps the flower, so it is not a way to sell it. */
export const honeyFrom = (flower: Item, skills: Skills): Way | null => wayTo(honey, flower, skills);

/** What a Fish Pond with this fish gives, and what a jar makes from that. The player keeps the fish. */
export function roeFrom(fish: Item, skills: Skills): { roe: Way; aged: Way } | null {
	const ofFish = wayTo(roe, fish, skills);
	if (!ofFish) return null;
	const aged = fish.id === CAVIAR_FISH ? wayOf(caviar, { item: fish.id, count: 1 }, caviar.sellPrice, skills) : wayOf(agedRoe, { item: fish.id, count: 1 }, priceFrom(agedRoe, ofFish.gold), skills);
	return aged && { roe: ofFish, aged };
}

export type Source = { from: Item; way: Way };

/** Everything that this good can be made from, the most gold first. Empty for a good that is always made from the same thing. */
export function sourcesOf(good: Item, skills: Skills): Source[] {
	const isFromRoe = good === agedRoe || good === caviar;
	if (!isFromRoe && !good.madeFromAny && !good.oneOf) return [];
	return items
		.flatMap((from) => {
			const way = isFromRoe ? roeFrom(from, skills)?.aged : wayTo(good, from, skills);
			return way?.item === good ? [{ from, way }] : [];
		})
		.sort((a, b) => b.way.gold - a.way.gold);
}

/** For a good that is always made from the same thing, such as a Copper Bar from 5 Copper Ore. */
export function onlySourceOf(good: Item): { from: Item; count: number; fuel?: Item } | null {
	const [only, ...others] = good.machine ? withoutFuel(good) : [];
	const from = only && itemById.get(only.item);
	return from && others.length === 0 ? { from, count: only.count, fuel: fuelOf(good) } : null;
}

/** Null when the machine does not take this thing, or when the good has no price. */
function wayTo(good: Item, thing: Item, skills: Skills): Way | null {
	const choice = choiceFor(good, thing);
	if (!choice) return null;
	const base = good.pricing ? thing.sellPrice && priceFrom(good, thing.sellPrice) : good.sellPrice;
	return wayOf(good, choice, base, skills);
}

/** The game rounds the price of one, so the number comes last. */
function wayOf(good: Item, { count, quality, yields = good.yields ?? 1 }: Choice, base: number | null, skills: Skills): Way | null {
	if (base === null) return null;
	const ofQuality = quality ? Math.floor((base * QUALITY_PERCENT[quality]) / 100) : base;
	const gold = priceWith(ofQuality, good.bonuses, skills) * yields;
	return { item: good, needs: count, makes: yields, quality, fuel: fuelOf(good), gold, each: gold / count };
}

const priceFrom = ({ pricing }: Item, price: number): number | null => (pricing ? Math.floor(price * pricing.times) + pricing.plus : null);

function choiceFor(good: Item, thing: Item): Choice | undefined {
	const { madeFromAny, oneOf } = good;
	if (madeFromAny) return thing.group && madeFromAny.groups.includes(thing.group) && !madeFromAny.except?.includes(thing.id) ? { item: thing.id, count: madeFromAny.count } : undefined;
	const parts = oneOf ?? withoutFuel(good);
	return oneOf || parts.length === 1 ? parts.find(({ item }) => item === thing.id) : undefined;
}

const FUEL = 'coal';
/** Coal itself can be the only thing that goes in. Then it is not fuel. */
const withoutFuel = ({ ingredients = [] }: Item): Choice[] => (ingredients.length > 1 ? ingredients.filter(({ item }) => item !== FUEL) : ingredients);
const burnsFuel = (good: Item): boolean => good.fuel !== undefined || withoutFuel(good).length < (good.ingredients?.length ?? 0);
const fuelOf = (good: Item): Item | undefined => (burnsFuel(good) ? itemById.get(FUEL) : undefined);
