// Some items are only partly in season: "Fall, Winter with Rain Totem". The wiki says it in words, and this list says what the words mean.
// The key is the exact text of the wiki. When the wiki changes a text, a test fails and tells you to look at it again.
import type { Season } from './types.ts';

export type SeasonNote = {
	/** What is special in a season: where, when or how you get it then. */
	special: Partial<Record<Season, string>>;
	/** For a crop that also grows wild: the seasons when it does. */
	wild?: Season[];
};

const RAIN_TOTEM = 'Only with a Rain Totem';
const NIGHT_MARKET = 'Only at the Night Market, days 15–17';
const GINGER_ISLAND = 'Only on Ginger Island';
const FARM_CAVE = 'Only in the farm cave';

const outside = (season: Season, text: string): SeasonNote => ({
	special: Object.fromEntries((['spring', 'summer', 'fall', 'winter'] as const).filter((other) => other !== season).map((other) => [other, text])),
});

export const SEASON_NOTES: Record<string, SeasonNote> = {
	// Fish
	'Spring, Summer, Fall in The Mountain Lake, Any in Secret Woods, The Sewers or Mutant Bug Lair': { special: { winter: 'Not in the Mountain Lake' } },
	"Spring, Fall, Secret Woods/Witch's Swamp: Spring, Summer, Fall, Only with Rain Totem: Winter": { special: { summer: "Only in the Secret Woods and Witch's Swamp", winter: RAIN_TOTEM } },
	'All (Beach Farm, Dangerous Mines), Winter (The Beach)': outside('winter', 'Only on the Beach Farm or in the Dangerous Mines'),
	'All (Beach Farm, Dangerous Mines), Summer (The Beach)': outside('summer', 'Only on the Beach Farm or in the Dangerous Mines'),
	'Summer, Winter (during Night Market (15-17)), All (Ginger Island)': { special: { spring: GINGER_ISLAND, fall: GINGER_ISLAND, winter: 'Only at the Night Market, days 15–17, or on Ginger Island' } },
	'Summer, Fall, Winter with Rain Totem': { special: { winter: RAIN_TOTEM } },
	'Summer, Fall, Winter during Night Market (15-17)': { special: { winter: NIGHT_MARKET } },
	'Summer, Winter, Ginger Island (except Island North): All': { special: { spring: GINGER_ISLAND, fall: GINGER_ISLAND } },
	'Fall, Winter with Rain Totem': { special: { winter: RAIN_TOTEM } },

	// Plants
	'All on Ginger Island, Summer in Stardew Valley': outside('summer', GINGER_ISLAND),
	'All on Ginger Island, Summer in the valley': outside('summer', GINGER_ISLAND),
	'All on Ginger Island, Summer in the Valley': outside('summer', GINGER_ISLAND),
	'Summer in Stardew Valley, All on Ginger Island': outside('summer', GINGER_ISLAND),
	'Summer (Summer Seeds and Foraging), Fall (Grape Starter)': { special: { fall: 'Only from a Grape Starter' }, wild: ['summer'] },

	// Wild food
	'Spring 15-18 (bushes), All (the Farm Cave)': { special: { ...outside('spring', FARM_CAVE).special, spring: 'On bushes, days 15–18' } },
	'Summer, All (The Farm Cave)': outside('summer', FARM_CAVE),
	'Summer, All on Ginger Island Jungle, Skull Cavern and Dangerous Mines': outside('summer', 'Only on Ginger Island, in the Skull Cavern or in the Dangerous Mines'),
	'Spring (Secret Woods), Summer (Forest Farm), Fall (Stardew Valley, Secret Woods, Forest Farm), All (Dangerous Mines, Ginger Island mushroom cave)': {
		special: { spring: 'In the Secret Woods', summer: 'Only on the Forest Farm', winter: 'Only in the Dangerous Mines or on Ginger Island' },
	},
	'Summer (Secret Woods), Fall (Secret Woods, Forest Farm), All (other)': { special: {} },

	// Made on the farm
	'Spring, Summer, Fall, All Seasons on Ginger Island': { special: { winter: GINGER_ISLAND } },
};
