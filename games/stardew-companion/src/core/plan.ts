// The planting plan: what you can buy today, and what it brings in.
import { averageHarvest, growingOf } from './crops.ts';
import type { Growing } from './crops.ts';
import { festivals } from './data.ts';
import { DAYS_IN_SEASON, plantsIn } from './seasons.ts';
import type { Plant } from './seasons.ts';
import type { Item, ItemId, SeedSale, Season, Skill } from './types.ts';

/** Where you are in the game, and what you want to plant. */
export type Plan = {
	/** The skills of the player. Each price in the app uses them. */
	skills: Skill[];
	day: number;
	gold: number;
	isLaterYear: boolean;
	hasDesert: boolean;
	/** How many of each seed, for each season. A seed that is not on sale any more stays in here, in case the day goes back. */
	seeds: Partial<Record<Season, Record<ItemId, number>>>;
};

/** What a new farm in the game starts with. */
export const newPlan = (): Plan => ({ day: 1, gold: 500, isLaterYear: false, hasDesert: false, skills: [], seeds: {} });

export const MAX_GOLD = 99_999_999;
export const MAX_SEEDS = 9_999;

/** A seed that you can buy today. `profit` is for one seed, over all its harvests. */
export type Offer = Growing & { item: Item; sale: SeedSale; count: number; profit: number };

export type WhyNot = 'no-shop' | 'no-crop' | 'too-late' | 'later-year' | 'desert' | 'festival';
export type NotToday = { plant: Plant; why: WhyNot };

export type Shop = { offers: Offer[]; notToday: NotToday[]; trees: Item[] };

/** Every seed of the season: what you can buy today, the best earner per day first, and why you cannot buy the others. */
export function shopFor(plan: Plan, season: Season): Shop {
	const { crops, trees } = plantsIn(season);
	const shop: Shop = { offers: [], notToday: [], trees };
	for (const plant of crops) {
		const { item } = plant;
		const growing = growingOf(item, season, plan.day, plan.skills);
		const why = whyNot(item, growing, plan);
		if (why || !growing || !item.sale) shop.notToday.push({ plant, why: why ?? 'no-crop' });
		else shop.offers.push({ ...growing, item, sale: item.sale, count: plan.seeds[season]?.[item.id] ?? 0, profit: growing.days.length * growing.gold - item.sale.price });
	}
	const perDay = (offer: Offer) => offer.profit / (offer.days.at(-1)! - plan.day);
	shop.offers.sort((a, b) => perDay(b) - perDay(a));
	return shop;
}

function whyNot({ sale }: Item, growing: Growing | null, plan: Plan): WhyNot | null {
	if (!sale) return 'no-shop';
	if (!growing) return 'no-crop';
	if (growing.days.length === 0) return 'too-late';
	if (sale.fromYear && !plan.isLaterYear) return 'later-year';
	if (sale.shop === 'oasis' && !plan.hasDesert) return 'desert';
	return sale.shop === 'egg-festival' && plan.day !== eggFestivalDay ? 'festival' : null;
}

/** Where one seed stands in the plan, seen from its own page. `why` tells why you cannot buy it that day. */
export type SeedInPlan = { season: Season; count: number; why: WhyNot | null };

/** The season of the calendar, or the first one of the seed. Null for a seed that grows all year, because the plan has none of those. */
export function seedInPlan(plan: Plan, seed: Item, calendar: Season): SeedInPlan | null {
	const season = seed.seasons?.includes(calendar) ? calendar : seed.seasons?.[0];
	if (!season) return null;
	const { offers, notToday } = shopFor(plan, season);
	const offer = offers.find(({ item }) => item === seed);
	if (offer) return { season, count: offer.count, why: null };
	const other = notToday.find(({ plant }) => plant.item === seed);
	return other ? { season, count: 0, why: other.why } : null;
}

export const eggFestivalDay = festivals.find((festival) => festival.id === 'egg-festival')!.from;

/** `pieces` is how many crops you pick that day, on average. */
export type HarvestDay = { day: number; gold: number; picked: { crop: Item; pieces: number }[] };

/** `left` is below zero when the seeds cost more than you have. `later` comes in after this season, such as corn in fall. */
export type Outcome = { cost: number; left: number; sales: number; end: number; later: number; harvests: HarvestDay[] };

export function outcomeOf(offers: Offer[], plan: Plan): Outcome {
	const byDay = new Map<number, HarvestDay>();
	let cost = 0;
	for (const { crop, count, sale, days, gold } of offers) {
		if (count === 0) continue;
		cost += count * sale.price;
		for (const day of days) {
			const harvest = byDay.get(day) ?? { day, gold: 0, picked: [] };
			harvest.gold += count * gold;
			harvest.picked.push({ crop, pieces: Math.round(count * averageHarvest(crop.harvest!)) });
			byDay.set(day, harvest);
		}
	}
	const all = [...byDay.values()].sort((a, b) => a.day - b.day);
	const harvests = all.filter(({ day }) => day <= DAYS_IN_SEASON);
	const sales = goldOf(harvests);
	const left = plan.gold - cost;
	return { cost, left, sales, end: left + sales, later: goldOf(all) - sales, harvests };
}

const goldOf = (harvests: HarvestDay[]) => Math.round(harvests.reduce((sum, { gold }) => sum + gold, 0));

/** The most of this seed that the gold allows, next to the other seeds in the plan. */
export function mostOf({ count, sale }: Offer, left: number): number {
	return Math.min(MAX_SEEDS, Math.max(count, count + Math.floor(left / sale.price)));
}

export function withSeeds(plan: Plan, season: Season, id: ItemId, count: number): Plan {
	const { [id]: _, ...others } = plan.seeds[season] ?? {};
	return { ...plan, seeds: { ...plan.seeds, [season]: count > 0 ? { ...others, [id]: count } : others } };
}

export const withoutSeeds = (plan: Plan, season: Season): Plan => ({ ...plan, seeds: { ...plan.seeds, [season]: {} } });
