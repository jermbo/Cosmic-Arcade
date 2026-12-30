// Answers "Who gets which gift?": the birthdays of a season, with the gift that is the least work first.
import { growsFor } from './crops.ts';
import { birthdaysIn, getItems, universalGiftsFor } from './data.ts';
import { watersOf } from './fish.ts';
import type { Plan } from './plan.ts';
import { isRodFish, specialIn, wildIn } from './seasons.ts';
import type { Item, Season, Villager, VillagerId } from './types.ts';

/** How you get a gift, from the least work to the most. */
export const GIFT_WAYS = ['buy', 'pick-up', 'grow', 'catch', 'crab-pot', 'mine', 'make', 'animal', 'tree', 'deep-mine', 'desert', 'geode', 'cook', 'far-fish', 'too-slow', 'other-season', 'book', 'rare'] as const;
export type GiftWay = (typeof GIFT_WAYS)[number];

/** For a plant, `days` is how long it grows and `plantBy` is the last day to plant it for the birthday. */
export type Gift = { item: Item; way: GiftWay; days?: number; plantBy?: number };

/** What the player can do. The birthday is there when the gift is for that day. */
type Moment = { season: Season; plan: Plan; birthday?: number };

/** A machine makes them, but only late in the game. */
const LATE_BARS = ['iridium-bar', 'radioactive-bar'];
/** A stone that is worth more than this is far down in the Mines. */
const DEEP_PRICE = 500;

export function giftOf(item: Item, { season, plan, birthday }: Moment): Gift {
	const source = item.source ?? '';
	const isIn = !item.seasons || item.seasons.includes(season);
	const gift = (way: GiftWay): Gift => ({ item, way });

	if (/The Saloon/.test(source) || (/Ice Cream Stand/.test(source) && season === 'summer')) return gift('buy');
	if (item.kind === 'Book') return gift('book');
	if (/^Foraging in the Desert|^The Desert/.test(source)) return gift('desert');
	if (wildIn(season).now.includes(item) && !specialIn(item, season)) return gift('pick-up');
	if (!isIn) return gift('other-season');
	if (item.seed) {
		const days = growsFor(item, plan.skills);
		if (!days) return gift('rare');
		if (birthday === undefined) return { item, way: 'grow', days };
		return birthday > days ? { item, way: 'grow', days, plantBy: birthday - days } : { item, way: 'too-slow', days };
	}
	if (/^Crab Pot/.test(source)) return gift('crab-pot');
	if (isRodFish(item)) return gift(watersOf(item, season).some((water) => water === 'special' || water === 'legend') ? 'far-fish' : 'catch');
	if (item.kind === 'Mineral') {
		if (!/Node|Mining|The Mines/.test(source)) return gift('geode');
		return gift((item.sellPrice ?? 0) > DEEP_PRICE ? 'deep-mine' : 'mine');
	}
	if (item.kind === 'Dish') return gift('cook');
	if (item.kind === 'Animal product') return gift('animal');
	if (item.machine && !LATE_BARS.includes(item.id)) return gift('make');
	return gift(/ Tree$/.test(source) ? 'tree' : 'rare');
}

/** The least work first. Of two that are the same work, the one that costs you the least gold. */
export function easiestFirst(items: Item[], moment: Moment): Gift[] {
	const work = ({ way }: Gift) => (way === 'desert' && moment.plan.hasDesert ? GIFT_WAYS.indexOf('grow') : GIFT_WAYS.indexOf(way));
	return items.map((item) => giftOf(item, moment)).sort((a, b) => work(a) - work(b) || worth(a) - worth(b));
}

/** A thing with no price goes last. */
const worth = ({ item }: Gift) => item.sellPrice ?? Number.MAX_SAFE_INTEGER;

/** You cannot give them a gift from the first day on. */
export const MEET_LATER: Record<VillagerId, string> = {
	kent: 'Comes home in year 2',
	leo: 'Lives on Ginger Island',
	sandy: 'Lives in the desert',
	krobus: 'Lives in the Sewers',
	dwarf: 'Lives behind a rock in the Mines',
};

const EASY: GiftWay[] = ['buy', 'pick-up', 'grow', 'catch', 'crab-pot', 'mine'];
export const isEasy = ({ way }: Gift): boolean => EASY.includes(way);

/** `liked` is only there when every loved gift is a lot of work. */
export type Birthday = { villager: Villager; day: number; loved: Gift[]; liked?: Gift };

export function birthdayGifts(season: Season, plan: Plan): Birthday[] {
	return birthdaysIn(season).map(({ villager, day }) => {
		const moment = { season, plan, birthday: day };
		const loved = easiestFirst(getItems(villager.loves), moment);
		if (loved.some(isEasy)) return { villager, day, loved };
		const likes = easiestFirst([...getItems(villager.likes), ...universalGiftsFor(villager).likes], moment).filter(isEasy);
		// Wild food costs nothing, so here it goes before what you buy.
		return { villager, day, loved, liked: likes.find(({ way }) => way === 'pick-up') ?? likes[0] };
	});
}
