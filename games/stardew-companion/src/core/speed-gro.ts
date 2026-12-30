// Compares each Speed-Gro for one crop: the days, the harvests and the gold.
import { growingOf, growsFor, harvestDays, lastDayOf } from './crops.ts';
import { items } from './data.ts';
import type { Plan } from './plan.ts';
import { hasSeasons } from './seasons.ts';
import type { Item, SeedSale, Season } from './types.ts';

/** From the slowest to the fastest. */
export const speedGros = items.filter((item) => item.speedGro).sort((a, b) => a.speedGro!.percent - b.speedGro!.percent);

/** `more` is the gold for one plant, next to a plant with no Speed-Gro. Without a `sale`, no shop has it and `more` does not count what it costs. */
export type Speed = { speedGro?: Item; growsFor: number; sale?: SeedSale; harvests: number[]; gold: number; more: number };

/** `season` is null for a plant that grows all year: then only the days count. The days of a harvest count on after day 28. */
export type SpeedComparison = { season: Season | null; lastDay: number; speeds: Speed[] };

/** One plant, planted on the day of the plan. A plant that gives one harvest is planted again the same day, as long as it can still be ready. */
export function compareSpeeds(crop: Item, seed: Item, plan: Plan, calendar: Season): SpeedComparison | null {
	if (!crop.growth?.stages) return null;
	const season = hasSeasons(seed) ? (seed.seasons!.includes(calendar) ? calendar : seed.seasons![0]) : null;
	const growing = season && growingOf(seed, season, plan.day, plan.skills);
	const lastDay = season ? lastDayOf(seed, season) : 0;
	const canGoToOasis = plan.hasDesert || seed.sale?.shop === 'oasis';
	const speeds = [undefined, ...speedGros].map((speedGro): Speed => {
		const wait = growsFor(crop, plan.skills, speedGro)!;
		const sale = speedGro && cheapest(speedGro.speedGro!.sales, canGoToOasis);
		const regrowDays = crop.harvest?.regrowDays;
		const harvests = growing ? harvestDays({ first: plan.day + wait, every: regrowDays ?? wait, last: lastDay }) : [];
		const seeds = regrowDays ? Math.min(1, harvests.length) : harvests.length;
		const cost = harvests.length > 0 ? seeds * (seed.sale?.price ?? 0) + (sale?.price ?? 0) : 0;
		return { speedGro, growsFor: wait, sale, harvests, gold: harvests.length * (growing?.gold ?? 0) - cost, more: 0 };
	});
	for (const speed of speeds) speed.more = Math.round(speed.gold - speeds[0].gold);
	return { season: growing ? season : null, lastDay, speeds };
}

/** The Speed-Gro from a shop that brings in the most. Null when none of them pays for itself. */
export function bestBuy({ speeds }: SpeedComparison): Speed | null {
	const [best] = speeds.filter(({ sale, more }) => sale && more > 0).sort((a, b) => b.more - a.more);
	return best ?? null;
}

/** The Oasis only counts for a player who can go there: with the desert open, or with a seed that only the Oasis sells. */
function cheapest(sales: SeedSale[], canGoToOasis: boolean): SeedSale | undefined {
	return sales.filter(({ shop }) => shop !== 'oasis' || canGoToOasis).sort((a, b) => a.price - b.price)[0];
}

/** The Oasis sells Deluxe Speed-Gro on Thursdays only. Every season starts on a Monday. */
const isThursday = (day: number) => day % 7 === 4;

/** The shop where the player can buy it on the day of the plan, for the lowest price. */
export function saleToday({ speedGro }: Item, season: Season, { day, isLaterYear, hasDesert }: Plan): SeedSale | undefined {
	const isOpen = ({ shop, fromYear, fromSpringDay = 1 }: SeedSale) => {
		if (shop === 'oasis') return hasDesert && isThursday(day);
		return isLaterYear || (!fromYear && (season !== 'spring' || day >= fromSpringDay));
	};
	return speedGro?.sales.filter(isOpen).sort((a, b) => a.price - b.price)[0];
}
