/** One customer at the counter: what they would pay, and how they take your price. */
import type { Random } from '../sculpt/random.ts';
import { CUSTOMER_IDS, customerOf, type CustomerId } from './customers.ts';
import { itemOf, type ItemId, type Tag } from './items.ts';

/** Written in the ledger in the morning, so that a trip has a goal. */
export interface Request {
	customer: CustomerId;
	tag: Tag;
}

export type Mood = 'pleased' | 'unsure' | 'insulted';
export type Outcome = 'sold' | 'refused' | 'left';

export interface Deal {
	request: Request;
	item?: ItemId;
	/** The most they would pay without a doubt. Hidden from the player. */
	limit: number;
	/** The moods on the slider are a little off, so the last coins are a gamble. */
	misread: number;
	patience: number;
	/** What they offer after they refused a price. */
	counter?: number;
}

const TASTE = { asked: 1.5, liked: 1.2, neutral: 0.95, disliked: 0.6 } as const;
export type Taste = keyof typeof TASTE;
const DOUBT_ENDS = 1.22;
const COUNTER_PART = 0.9;

export function writeRequests(random: Random): Request[] {
	const order = CUSTOMER_IDS.map((customer) => ({ customer, order: random.next() })).sort((a, b) => a.order - b.order);
	return order.map(({ customer }) => ({ customer, tag: random.pick(Object.keys(customerOf(customer).asks) as Tag[]) }));
}

export function meet(request: Request): Deal {
	return { request, limit: 0, misread: 1, patience: customerOf(request.customer).patience };
}

export function tasteFor({ customer, tag }: Request, item: ItemId): Taste {
	const { tags } = itemOf(item);
	const { likes, dislikes } = customerOf(customer);
	if (tags.includes(tag)) return 'asked';
	if (tags.some((mark) => dislikes.includes(mark))) return 'disliked';
	return tags.some((mark) => likes.includes(mark)) ? 'liked' : 'neutral';
}

export function show(deal: Deal, item: ItemId, random: Random) {
	deal.item = item;
	deal.limit = Math.round(itemOf(item).value * TASTE[tasteFor(deal.request, item)] * random.between(0.9, 1.1));
	deal.misread = random.between(0.93, 1.07);
	deal.counter = undefined;
}

/** How the customer looks at a price before you say it out loud. */
export function moodAt({ limit, misread }: Deal, price: number): Mood {
	const part = price / (limit * misread);
	if (part <= 1) return 'pleased';
	return part <= DOUBT_ENDS ? 'unsure' : 'insulted';
}

export const highestPrice = (item: ItemId) => itemOf(item).value * 2;

export function ask(deal: Deal, price: number, random: Random): Outcome {
	const doubt = (price / deal.limit - 1) / (DOUBT_ENDS - 1);
	if (doubt <= 0 || random.next() > doubt) return 'sold';
	deal.patience -= 1;
	if (deal.patience <= 0) return 'left';
	deal.counter = Math.max(1, Math.round(deal.limit * COUNTER_PART));
	return 'refused';
}
