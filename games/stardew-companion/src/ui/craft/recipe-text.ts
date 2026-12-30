// The words about a recipe and a building.
import type { Building, BuildingId } from '../../core/types.ts';

/** How the wiki says it, and how we say it. The first one that fits counts. */
const WAYS: [said: RegExp, words: string][] = [
	[/^Starter$/, 'You know it from the start'],
	[/^(\w+)(?: Skill Icon)? \(?Level (\d+)\)?$/, '$1 level $2'],
	[/^(\w+) \(Mail - (\d+)\+\)$/, 'A letter from $1 at $2 hearts'],
	[/^(\w+) \((\d+)-heart event\)$/, '$1 at $2 hearts'],
	[/^Qi's (?:Secret )?Walnut Room.*?(\d+) gem\)?$/i, "Qi's Walnut Room, $1 Qi Gems"],
	[/^(.+?),? for,? (.+)$/, 'Buy the recipe: $1, $2'],
	[/^(.+) \(([\d,]+g)\)$/, 'Buy the recipe: $1, $2'],
	[/^"(.+)" special order$/i, 'Special order: $1'],
	[/^"(.+)" quest$/, 'Quest: $1'],
];

/** "Farming Skill Icon (Level 8)" is "Farming level 8". */
export function recipeText(recipe: string): string {
	const way = WAYS.find(([said]) => said.test(recipe));
	return way ? recipe.replace(...way) : recipe;
}

export const daysText = ({ days }: Building): string => (days === 0 ? 'Ready at once' : `Ready in ${days} days`);

export const builderText = ({ builder }: Building): string => (builder === 'robin' ? 'Robin builds it' : 'The Wizard builds it');

/** What it is good for, in a few words. */
const NOTES: Record<BuildingId, string> = {
	barn: 'Room for 4 big animals',
	'big-barn': 'Room for 8 big animals',
	'deluxe-barn': 'Room for 12 big animals, and it feeds them',
	coop: 'Room for 4 small animals',
	'big-coop': 'Room for 8 small animals',
	'deluxe-coop': 'Room for 12 small animals, and it feeds them',
	'fish-pond': 'Keeps fish, and they give you roe',
	mill: 'Makes flour, sugar and rice',
	shed: 'An empty room for machines',
	'big-shed': 'An even bigger room for machines',
	silo: 'Keeps 240 Hay from the grass that you cut',
	'slime-hutch': 'Room for 20 slimes',
	stable: 'Comes with a horse',
	well: 'Fills your watering can',
	cabin: 'A home for a friend who plays with you',
	'shipping-bin': 'One more place to sell things',
	'pet-bowl': 'For one more pet',
	'house-upgrade-1': 'A bigger house with a kitchen',
	'house-upgrade-2': 'Two more rooms, and room for children',
	'house-upgrade-3': 'A cellar with casks for wine and cheese',
	'earth-obelisk': 'Takes you to the mountains',
	'water-obelisk': 'Takes you to the beach',
	'desert-obelisk': 'Takes you to the desert',
	'island-obelisk': 'Takes you to Ginger Island',
	'junimo-hut': 'Junimos live in it and harvest your crops',
	'gold-clock': 'Keeps weeds and stones off your farm',
};
export const buildingNote = ({ id }: Building): string => NOTES[id] ?? '';
