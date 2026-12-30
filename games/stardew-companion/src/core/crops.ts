// How a crop grows: its seed, its harvest days, and the gold that each harvest sells for. Normal quality.
import { itemById, items } from './data.ts';
import { daysToGrow } from './growth-stages.ts';
import { DAYS_IN_SEASON, seasonsLeft } from './seasons.ts';
import { priceWith, SKILLS } from './skills.ts';
import type { Skills } from './skills.ts';
import type { Harvest, Item, Season } from './types.ts';

const cropOfSeed = new Map(items.flatMap((item) => (item.seed ? [[item.seed, item] as const] : [])));

export const seedOf = (crop: Item): Item | undefined => (crop.seed ? itemById.get(crop.seed) : undefined);

/** A seed and its crop share one page, the page of the crop. Any other item has its own. */
export const pageItemOf = (item: Item): Item => cropOfSeed.get(item.id) ?? item;

/** `days` count on after day 28, so 31 is day 3 of the next season. `gold` is for one harvest of one plant, on average. */
export type Growing = { crop: Item; days: number[]; gold: number };

/** The days from the seed to the first harvest. `speedGro` is a kind of Speed-Gro. Without the stages of a plant, nothing makes it faster. */
export function growsFor(crop: Item, skills: Skills, speedGro?: Item): number | null {
	const { stages, days = null } = crop.growth ?? {};
	if (!stages) return days;
	const fromSkill = skills.includes('agriculturist') ? SKILLS.agriculturist.percent - 100 : 0;
	return daysToGrow(stages, (speedGro?.speedGro?.percent ?? 0) + fromSkill);
}

/** What one seed gives when you plant it on this day. Null when it gives no crop to sell. No days: there is no time left. */
export function growingOf(seed: Item, season: Season, day: number, skills: Skills, speedGro?: Item): Growing | null {
	const crop = cropOfSeed.get(seed.id);
	const wait = crop && growsFor(crop, skills, speedGro);
	if (!crop?.harvest || !crop.sellPrice || !wait) return null;

	const days = harvestDays({ first: day + wait, every: crop.harvest.regrowDays ?? Infinity, last: lastDayOf(seed, season) });
	return { crop, days, gold: averageHarvest(crop.harvest) * priceWith(crop.sellPrice, crop.bonuses, skills) };
}

/** The last day that the plant lives, counted from the start of this season. */
export const lastDayOf = (seed: Item, season: Season): number => seasonsLeft(seed, season) * DAYS_IN_SEASON;

export function harvestDays({ first, every, last }: { first: number; every: number; last: number }): number[] {
	const days: number[] = [];
	for (let harvest = first; harvest <= last; harvest += every) days.push(harvest);
	return days;
}

/** The chance of one more counts again for each one, so 20% gives 0.25 more on average. */
export function averageHarvest({ min, max = min, extraChance = 0 }: Harvest): number {
	return (min + max) / 2 + extraChance / (1 - extraChance);
}
