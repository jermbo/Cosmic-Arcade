// The words of the planting plan.
import { eggFestivalDay } from '../../core/plan.ts';
import type { HarvestDay, Offer, WhyNot } from '../../core/plan.ts';
import { DAYS_IN_SEASON } from '../../core/seasons.ts';
import type { Plant } from '../../core/seasons.ts';
import { SEASONS } from '../../core/types.ts';
import type { SeedSale, Season } from '../../core/types.ts';

export const goldText = (amount: number) => `${amount.toLocaleString('en')}g`;

/** For a day of the calendar, which has room for about six signs: "+950", "+12.1k". */
export const shortGold = (amount: number) => `+${shorten(amount)}`;
const shorten = (amount: number) => (amount < 10_000 ? Math.round(amount).toLocaleString('en') : `${Number((amount / 1000).toFixed(amount < 100_000 ? 1 : 0))}k`);

/** "summer 14". A day after 28 is in a later season. */
export function dayText(season: Season, day: number): string {
	const later = Math.floor((day - 1) / DAYS_IN_SEASON);
	return `${SEASONS[SEASONS.indexOf(season) + later]} ${day - later * DAYS_IN_SEASON}`;
}

const SHOPS: Record<SeedSale['shop'], string> = { pierre: "at Pierre's", oasis: 'at the Oasis', 'egg-festival': 'at the Egg Festival' };

export const shopText = ({ shop }: SeedSale): string => SHOPS[shop];

/** "50g at Pierre's", "40g at Pierre's, from year 2" or "100g at Pierre's, from spring 15". */
export const saleText = ({ price, shop, fromYear, fromSpringDay }: SeedSale): string => `${goldText(price)} ${SHOPS[shop]}${fromYear ? `, from year ${fromYear}` : fromSpringDay ? `, from spring ${fromSpringDay}` : ''}`;

/** Pierre's is the shop that everybody knows, so only the others are named: "20g each, ready spring 5" or "60g each, ready spring 11, then every 3 days". */
export function offerText({ sale, crop, days }: Offer, season: Season): string {
	const every = days.length > 1 && crop.harvest?.regrowDays;
	const again = every ? `, then every ${every === 1 ? 'day' : `${every} days`}` : '';
	return `${goldText(sale.price)} ${sale.shop === 'pierre' ? 'each' : SHOPS[sale.shop]}, ready ${dayText(season, days[0])}${again}`;
}

const WHY_NOT: Record<WhyNot, string> = {
	'no-shop': 'Not sold in a shop',
	'no-crop': 'Gives nothing to sell',
	'too-late': 'Too late to plant',
	'later-year': 'From year 2',
	desert: 'Sold in the desert',
	festival: `Sold on spring ${eggFestivalDay}`,
};
export const whyNotText = (why: WhyNot): string => WHY_NOT[why];

export function limitText({ days, lastDay }: Plant, season: Season): string {
	if (lastDay === null) return `Too slow for ${season}`;
	if (days === null || lastDay === 'any') return `Any day in ${season}`;
	return `Plant by day ${lastDay}`;
}

/** For a screen reader: "20 Parsnip and 5 Kale, 1,250g". */
export function harvestDayText({ picked, gold }: HarvestDay): string {
	return `${picked.map(({ crop, pieces, speedGro }) => `${pieces} ${crop.name}${speedGro ? ` with ${speedGro.name}` : ''}`).join(' and ')}, ${goldText(Math.round(gold))}`;
}
