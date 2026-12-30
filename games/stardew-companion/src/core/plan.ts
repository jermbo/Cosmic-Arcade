// The planting plan: what you can buy on a day, and what it brings in.
import { averageHarvest, growingOf } from './crops.ts';
import type { Growing } from './crops.ts';
import { festivals } from './data.ts';
import { DAYS_IN_SEASON, plantsIn } from './seasons.ts';
import type { Plant } from './seasons.ts';
import { saleToday, speedGros } from './speed-gro.ts';
import type { Item, ItemId, SeedSale, Season, Skill } from './types.ts';

/** Where you are in the game, and what you want to plant. */
export type Plan = {
	/** The skills of the player. Each price in the app uses them. */
	skills: Skill[];
	day: number;
	gold: number;
	/** How many plants you have the room and the time for. */
	room: number;
	isLaterYear: boolean;
	hasDesert: boolean;
	/** How many of each seed, for each season. A seed that is not on sale any more stays in here, in case the day goes back. */
	seeds: Partial<Record<Season, Record<ItemId, number>>>;
	/** The Speed-Gro for a seed, for each season. A seed that is not in here grows without it. */
	speedGros: Partial<Record<Season, Record<ItemId, ItemId>>>;
};

/** What a new farm in the game starts with. */
export const newPlan = (): Plan => ({ day: 1, gold: 500, room: 50, isLaterYear: false, hasDesert: false, skills: [], seeds: {}, speedGros: {} });

export const MAX_GOLD = 99_999_999;
export const MAX_SEEDS = 9_999;

/** A way to grow one seed: with no Speed-Gro, or with one kind. Without a `sale`, no shop has that kind on the day of the plan, and its cost does not count. */
export type SpeedChoice = Growing & { speedGro?: Item; sale?: SeedSale; price: number; profit: number };

/** A seed that you can buy that day, with the Speed-Gro that you picked. `price` and `profit` are for one seed with its Speed-Gro, over all its harvests. `choices` starts with no Speed-Gro. */
export type Offer = Growing & { item: Item; sale: SeedSale; count: number; speed: SpeedChoice; choices: SpeedChoice[]; price: number; profit: number };

export type WhyNot = 'no-shop' | 'no-crop' | 'too-late' | 'later-year' | 'desert' | 'festival';
export type NotToday = { plant: Plant; why: WhyNot };

export type Shop = { offers: Offer[]; notToday: NotToday[] };

/** Every seed of the season: what you can buy that day, the best earner per day first, and why you cannot buy the others. */
export function shopFor(plan: Plan, season: Season): Shop {
	const { crops } = plantsIn(season);
	const shop: Shop = { offers: [], notToday: [] };
	for (const plant of crops) {
		const { item } = plant;
		const choices = speedChoices(item, season, plan);
		const speed = pickSpeed(choices, plan.speedGros[season]?.[item.id]);
		const why = whyNot(item, speed ?? choices[0] ?? null, plan);
		if (why || !speed || !item.sale) shop.notToday.push({ plant, why: why ?? 'no-crop' });
		else {
			const { crop, days, gold, price, profit } = speed;
			shop.offers.push({ crop, days, gold, item, sale: item.sale, count: plan.seeds[season]?.[item.id] ?? 0, speed, choices, price, profit });
		}
	}
	/** The seed keeps its place when you pick a Speed-Gro, so it does not jump away under your finger. */
	const perDay = ({ choices: [plain], speed }: Offer) => {
		const { profit, days } = plain.days.length > 0 ? plain : speed;
		return profit / (days.at(-1)! - plan.day);
	};
	shop.offers.sort((a, b) => perDay(b) - perDay(a));
	return shop;
}

function speedChoices(seed: Item, season: Season, plan: Plan): SpeedChoice[] {
	return [undefined, ...speedGros].flatMap((speedGro) => {
		const growing = growingOf(seed, season, plan.day, plan.skills, speedGro);
		if (!growing || (speedGro && !growing.crop.growth?.stages)) return [];
		const sale = speedGro && saleToday(speedGro, season, plan);
		const price = (seed.sale?.price ?? 0) + (sale?.price ?? 0);
		return [{ ...growing, speedGro, sale, price, profit: growing.days.length * growing.gold - price }];
	});
}

/** What the player picked, when that is ready in time. Otherwise no Speed-Gro. When it is too late for that, the slowest kind that a shop has that day and that pays for itself. */
function pickSpeed(choices: SpeedChoice[], picked: ItemId | undefined): SpeedChoice | undefined {
	const inTime = choices.filter(({ days }) => days.length > 0);
	return inTime.find(({ speedGro }) => speedGro && speedGro.id === picked) ?? inTime.find(({ speedGro, sale, profit }) => !speedGro || (sale && profit > 0));
}

/** The gold that the Speed-Gro of one seed brings in, after its cost. A seed that is too late without it brings in nothing by itself. */
export function moreWithSpeed({ choices: [plain], profit }: Offer): number {
	return Math.round(profit - (plain.days.length > 0 ? plain.profit : 0));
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

/** `pieces` is how many crops you pick that day, on average. `speedGro` is what they grew with. */
export type HarvestDay = { day: number; gold: number; picked: { crop: Item; pieces: number; speedGro?: Item }[] };

/** How many you need of one kind. Without a `price`, no shop has it that day, so it is not in the cost. */
export type SpeedNeed = { speedGro: Item; count: number; price?: number };

/** `left` is below zero when the seeds cost more than you have. `later` comes in after this season, such as corn in fall. `moreWithSpeed` is what all the Speed-Gro brings in after its cost, also after this season. */
export type Outcome = { cost: number; left: number; sales: number; end: number; later: number; harvests: HarvestDay[]; speedNeeds: SpeedNeed[]; moreWithSpeed: number };

export function outcomeOf(offers: Offer[], plan: Plan): Outcome {
	const byDay = new Map<number, HarvestDay>();
	const needs = new Map<ItemId, SpeedNeed>();
	let cost = 0;
	let more = 0;
	for (const offer of offers) {
		const { crop, count, price, days, gold, speed: { speedGro, sale } } = offer;
		if (count === 0) continue;
		cost += count * price;
		if (speedGro) {
			needs.set(speedGro.id, { speedGro, count: count + (needs.get(speedGro.id)?.count ?? 0), price: sale?.price });
			more += count * moreWithSpeed(offer);
		}
		for (const day of days) {
			const harvest = byDay.get(day) ?? { day, gold: 0, picked: [] };
			harvest.gold += count * gold;
			harvest.picked.push({ crop, pieces: Math.round(count * averageHarvest(crop.harvest!)), speedGro });
			byDay.set(day, harvest);
		}
	}
	const all = [...byDay.values()].sort((a, b) => a.day - b.day);
	const harvests = all.filter(({ day }) => day <= DAYS_IN_SEASON);
	const sales = goldOf(harvests);
	const left = plan.gold - cost;
	return { cost, left, sales, end: left + sales, later: goldOf(all) - sales, harvests, speedNeeds: [...needs.values()], moreWithSpeed: more };
}

const goldOf = (harvests: HarvestDay[]) => Math.round(harvests.reduce((sum, { gold }) => sum + gold, 0));

/** The most of this seed that the gold allows, next to the other seeds in the plan. Each one comes with its Speed-Gro. */
export function mostOf({ count, price }: Offer, left: number): number {
	return Math.min(MAX_SEEDS, Math.max(count, count + Math.floor(left / price)));
}

export function withSeeds(plan: Plan, season: Season, id: ItemId, count: number): Plan {
	if (count > 0) return { ...plan, seeds: { ...plan.seeds, [season]: { ...plan.seeds[season], [id]: count } } };
	return { ...withSpeedGro(plan, season, id, null), seeds: { ...plan.seeds, [season]: without(plan.seeds[season], id) } };
}

export function withSpeedGro(plan: Plan, season: Season, id: ItemId, speedGro: ItemId | null): Plan {
	const others = without(plan.speedGros[season], id);
	return { ...plan, speedGros: { ...plan.speedGros, [season]: speedGro ? { ...others, [id]: speedGro } : others } };
}

function without<Value>(all: Record<ItemId, Value> = {}, gone: ItemId): Record<ItemId, Value> {
	const { [gone]: _, ...others } = all;
	return others;
}

export const withoutSeeds = (plan: Plan, season: Season): Plan => ({ ...plan, seeds: { ...plan.seeds, [season]: {} }, speedGros: { ...plan.speedGros, [season]: {} } });
