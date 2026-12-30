// Answers "What can I catch?": the fish that bite at a time of the day, in dry weather or in the rain.
import { fishIn, skyFor, specialIn } from './seasons.ts';
import type { Item, Season } from './types.ts';

/** The hours of the game run from 6 to 26, because the day ends at 2am. */
type Hours = { from: number; to: number };
export const DAY_PARTS = {
	morning: { from: 6, to: 12 },
	afternoon: { from: 12, to: 18 },
	night: { from: 18, to: 26 },
} satisfies Record<string, Hours>;
export type DayPart = keyof typeof DAY_PARTS;

/** What you see when you look outside. */
export type Moment = { part: DayPart; isRaining: boolean };

/** The places that everybody can reach come first. "special" is far away, or needs something first. */
export const WATERS = ['ocean', 'river', 'lake', 'special', 'legend'] as const;
export type Water = (typeof WATERS)[number];

const WATER_OF_PLACE: Record<string, Water> = { Ocean: 'ocean', 'The Beach': 'ocean', River: 'river', 'Forest River': 'river', 'Town River': 'river', 'Mountain Lake': 'lake' };

/** You can catch each of these one time. */
const LEGENDS = ['angler', 'crimsonfish', 'glacierfish', 'legend', 'mutant-carp'];
/** These are only there during a quest of Mr. Qi. */
const QUEST_FISH = ['ms-angler', 'son-of-crimsonfish', 'glacierfish-jr', 'legend-ii', 'radioactive-carp'];
export const isQuestFish = ({ id }: Item): boolean => QUEST_FISH.includes(id);

export function watersOf(fish: Item, season: Season): Water[] {
	if (LEGENDS.includes(fish.id) || isQuestFish(fish)) return ['legend'];
	if (specialIn(fish, season)) return ['special'];
	const waters = (fish.catch?.place ?? '').split(', ').flatMap((place) => WATER_OF_PLACE[place] ?? []);
	return waters.length > 0 ? [...new Set(waters)] : ['special'];
}

const HOURS = /(\d+)(am|pm)\s*[-–]\s*(\d+)(am|pm)/g;

/** The hours of a normal day. The wiki adds the ones of a festival or of one place behind a comma. */
export function hoursText(fish: Item): string {
	const parts = (fish.catch?.time ?? '').split(', ');
	const normal = parts.filter((part) => !/during|Waterfalls/.test(part));
	return (normal.length > 0 ? normal : parts).join(', ');
}

export function hoursOf(fish: Item): Hours[] {
	const hours = [...hoursText(fish).matchAll(HOURS)].map(([, from, fromHalf, to, toHalf]) => ({ from: toHour(from, fromHalf), to: toHour(to, toHalf) }));
	return hours.length > 0 ? hours : [{ from: 6, to: 26 }];
}

/** 12am, 1am and 2am belong to the night of the day before. */
function toHour(text: string, half: string): number {
	const hour = (Number(text) % 12) + (half === 'pm' ? 12 : 0);
	return hour < 6 ? hour + 24 : hour;
}

/** One hour is not worth the walk: a fish that stops at 7pm is not a fish of the night. */
const LONG_ENOUGH = 2;

export function bitesAt(fish: Item, { part, isRaining }: Moment): boolean {
	const { from, to } = DAY_PARTS[part];
	const sky = skyFor(fish);
	if (sky === (isRaining ? 'sun' : 'rain')) return false;
	return hoursOf(fish).some((hours) => Math.min(hours.to, to) - Math.max(hours.from, from) >= LONG_ENOUGH);
}

export type Catch = { water: Water; fish: Item[] };

/** `now` is by place, and the fish that sells best comes first. `later` is in season too, but at another time or in other weather. */
export function whatBites(season: Season, moment: Moment, isWanted: (fish: Item) => boolean = () => true): { now: Catch[]; later: Item[] } {
	const { now: seasonal, always } = fishIn(season);
	const all = [...seasonal, ...always].filter(isWanted).sort((a, b) => (b.sellPrice ?? 0) - (a.sellPrice ?? 0));
	const biting = all.filter((fish) => bitesAt(fish, moment));
	const now = WATERS.map((water) => ({ water, fish: biting.filter((fish) => watersOf(fish, season).includes(water)) }));
	return { now: now.filter(({ fish }) => fish.length > 0), later: all.filter((fish) => !biting.includes(fish)) };
}
