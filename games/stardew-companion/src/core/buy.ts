// Answers "What should I buy?": the seeds that bring in the most for the gold and the room that you have.
import { shopFor } from './plan.ts';
import type { Offer, Plan, SpeedChoice } from './plan.ts';
import type { Season } from './types.ts';

/** "most": the most gold in the end. "fast": the first harvest comes soonest. */
export type Goal = 'most' | 'fast';

/** One kind of seed, as many as you can buy and plant. `speed` tells if a Speed-Gro pays for itself. `earns` is after the cost. */
export type Advice = { offer: Offer; speed: SpeedChoice; count: number; cost: number; earns: number };

/** The best buy first. When there is none, `cheapest` is the price of the cheapest seed on sale, or null when no seed is on sale. */
export type Answer = { advice: Advice[]; cheapest: number | null };

export function whatToBuy(plan: Plan, season: Season, goal: Goal): Answer {
	// The Speed-Gro that you picked in the planting plan does not count here.
	const { offers } = shopFor({ ...plan, speedGros: {} }, season);
	const advice = offers.map((offer) => bestWay(offer, plan)).filter(({ count, earns }) => count > 0 && earns > 0);
	const firstDay = ({ speed }: Advice) => speed.days[0];
	advice.sort((a, b) => (goal === 'fast' ? firstDay(a) - firstDay(b) : 0) || b.earns - a.earns);
	return { advice, cheapest: offers.length > 0 ? Math.min(...offers.map(({ sale }) => sale.price)) : null };
}

/** With little gold, more seeds are better. With little room, a Speed-Gro can be. */
function bestWay(offer: Offer, { gold, room }: Plan): Advice {
	const ways = offer.choices
		.filter(({ speedGro, sale, days }) => days.length > 0 && (!speedGro || sale))
		.map((speed) => {
			const count = Math.min(room, Math.floor(gold / speed.price));
			return { offer, speed, count, cost: count * speed.price, earns: Math.round(count * speed.profit) };
		});
	return ways.reduce((best, way) => (way.earns > best.earns ? way : best));
}
