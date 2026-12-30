// The words about growing with Speed-Gro.
import { bestBuy } from '../../core/speed-gro.ts';
import type { Speed, SpeedComparison } from '../../core/speed-gro.ts';
import { goldText, saleText } from '../season/plan-text.ts';

/** "100g at Pierre's", "80g at the Oasis, on Thursdays" or "Only from crafting". */
export function priceText({ speedGro, sale }: Speed): string | undefined {
	if (!speedGro) return undefined;
	if (!sale) return 'Only from crafting';
	return `${saleText(sale)}${sale.shop === 'oasis' ? ', on Thursdays' : ''}`;
}

/** "11 days to grow, 5 harvests". A plant that grows all year has no last harvest. */
export function harvestsText({ growsFor, harvests }: Speed, isInSeason: boolean): string {
	const days = `${growsFor} ${growsFor === 1 ? 'day' : 'days'} to grow`;
	if (!isInSeason) return days;
	return `${days}, ${harvests.length === 0 ? 'not ready in time' : harvests.length === 1 ? '1 harvest' : `${harvests.length} harvests`}`;
}

/** "+51g", "−50g" or "Same gold". */
export function moreText({ more }: Speed): string {
	if (more === 0) return 'Same gold';
	return `${more > 0 ? '+' : '−'}${goldText(Math.abs(more))}`;
}

/** The answer in one line. */
export function verdictText(comparison: SpeedComparison): string {
	if (comparison.speeds.every(({ harvests }) => harvests.length === 0)) return 'Too late to plant: nothing is ready in time.';
	const best = bestBuy(comparison);
	return best ? `${best.speedGro!.name} pays off: ${goldText(best.more)} more for each plant.` : 'Speed-Gro from a shop does not pay for itself on this day.';
}
