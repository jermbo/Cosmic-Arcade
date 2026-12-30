// The growing time and the harvest of a crop, in words.
import type { Growth, Harvest, Item } from '../core/types.ts';

/** The number says "every day", but the bush rests for most of the season. */
const REGROW_NOTES: Record<string, string> = { 'tea-leaves': 'Every day in the last week of the season' };

/** "13 days", "8 days (6 when irrigated)" or "Varies". */
export function growthText({ days, irrigatedDays }: Growth): string {
	if (days === null) return 'Varies';
	return `${days} days${irrigatedDays ? ` (${irrigatedDays} when irrigated)` : ''}`;
}

/** "Gives 3" or "Gives 4 to 7". */
export const harvestText = ({ min, max }: Harvest): string => `Gives ${max ? `${min} to ${max}` : min}`;

/** "2% chance of more". */
export const chanceText = ({ extraChance }: Harvest): string | undefined => (extraChance ? `${Number((extraChance * 100).toFixed(1))}% chance of more` : undefined);

/** "Every 4 days". A crop that gives one harvest has none. */
export function regrowText({ id, harvest }: Item): string | undefined {
	const days = harvest?.regrowDays;
	if (!days) return undefined;
	return REGROW_NOTES[id] ?? (days === 1 ? 'Every day' : `Every ${days} days`);
}
