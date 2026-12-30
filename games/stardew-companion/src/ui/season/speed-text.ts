// The words about Speed-Gro in the planting plan.
import { moreWithSpeed } from '../../core/plan.ts';
import type { Offer, Outcome, SpeedChoice, SpeedNeed } from '../../core/plan.ts';
import { goldText, shopText } from './plan-text.ts';

/** "None", "Speed-Gro", "Deluxe" or "Hyper". */
export const shortName = ({ speedGro }: SpeedChoice): string => (speedGro ? speedGro.name.replace(/ Speed-Gro$/, '') : 'None');

/** What one plant earns more with this choice: "+51g", "−100g", "0g" or "Too late". Without a price, a number would look better than it is. */
export function shortMore(choice: SpeedChoice, offer: Offer): string {
	if (choice.days.length === 0) return 'Too late';
	if (!choice.speedGro) return 'As it is';
	return choice.sale ? signedGold(moreWithSpeed({ ...offer, profit: choice.profit })) : 'Not sold';
}

/** What the picked Speed-Gro changes, and what it costs. */
export function speedText(offer: Offer): string {
	const { speed, choices: [plain], crop } = offer;
	if (!speed.speedGro) return 'Speed-Gro: what one plant earns more or less with it.';
	const price = speed.sale ? `${goldText(speed.sale.price)} ${shopText(speed.sale)}, for each seed.` : `No shop has it on this day. ${beforeCost(moreWithSpeed(offer))}`;
	if (plain.days.length === 0) return `Too late without it. ${price}`;
	const sooner = plain.days[0] - speed.days[0];
	const extra = speed.days.length - plain.days.length;
	const change = `Ready ${counted(sooner, 'day')} sooner${extra > 0 ? `, ${counted(extra, 'harvest')} more` : ''}.`;
	const again = crop.harvest?.regrowDays ? '' : ' The plan counts one harvest, so it only pays when you plant again.';
	return `${change} ${price}${again}`;
}

const beforeCost = (more: number) => (more > 0 ? `One plant earns ${goldText(more)} more with it, before its cost.` : 'One plant earns no more with it.');

/** "You need 10 Speed-Gro and 2 Hyper Speed-Gro. No shop has Hyper Speed-Gro on this day, so its cost is not counted." */
export function needsText(needs: SpeedNeed[]): string {
	const list = needs.map(({ speedGro, count, price }) => `${count} ${speedGro.name}${price ? ` (${goldText(price)} each)` : ''}`);
	const uncounted = needs.filter(({ price }) => !price).map(({ speedGro }) => speedGro.name);
	return `You need ${list.join(' and ')}.${uncounted.length > 0 ? ` No shop has ${uncounted.join(' or ')} on this day, so that cost is not counted.` : ''}`;
}

export function resultText({ moreWithSpeed: more }: Outcome): string {
	if (more === 0) return 'It brings in as much as it costs.';
	return more > 0 ? `It brings in ${goldText(more)} more than it costs.` : `It costs ${goldText(-more)} more than it brings in.`;
}

const signedGold = (gold: number) => `${gold > 0 ? '+' : gold < 0 ? '−' : ''}${goldText(Math.abs(gold))}`;
const counted = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
