// The words of the answer to "What should I buy?".
import type { Advice } from '../../core/buy.ts';
import type { Season } from '../../core/types.ts';
import { dayText, goldText } from '../season/plan-text.ts';

/** "8 Green Bean" or "50 Blueberry with Speed-Gro" */
export const adviceName = ({ offer, count, speed }: Advice): string => `${count.toLocaleString('en')} ${offer.crop.name}${speed.speedGro ? ` with ${speed.speedGro.name}` : ''}`;

/** "Ready spring 11, then every 3 days" */
export function readyText({ offer, speed }: Advice, season: Season): string {
	const every = speed.days.length > 1 && offer.crop.harvest?.regrowDays;
	return `Ready ${dayText(season, speed.days[0])}${every ? `, then every ${every === 1 ? 'day' : `${every} days`}` : ''}`;
}

/** Why there is no answer. */
export function noAdviceText(cheapest: number | null, gold: number, season: Season, day: number): string {
	if (season === 'winter') return 'No seed from a shop grows outside in winter. Keep your gold for spring.';
	if (cheapest === null) return `It is too late to plant on ${season} ${day}. Nothing is ready before the season ends.`;
	if (gold < cheapest) return `You need at least ${goldText(cheapest)}. That is the cheapest seed on this day.`;
	return `No seed pays for itself on ${season} ${day}. Keep your gold for the next season.`;
}
