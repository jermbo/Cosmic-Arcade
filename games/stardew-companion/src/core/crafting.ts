// The recipes that you craft by hand, in groups.
import { items } from './data.ts';
import type { Item } from './types.ts';

export type CraftGroup = { id: string; title: string; recipes: Item[] };

/** The headings of the wiki, in fewer groups and with the most useful one first. */
const GROUPS = [
	{ id: 'machines', title: 'Machines', headings: ['Artisan Equipment', 'Refining Equipment'] },
	{ id: 'soil', title: 'Sprinklers and soil', headings: ['Sprinklers', 'Fertilizer'] },
	{ id: 'tools', title: 'Helpers', headings: ['Misc'] },
	{ id: 'chests', title: 'Chests', headings: ['Storage Equipment'] },
	{ id: 'seeds', title: 'Seeds', headings: ['Seeds'] },
	{ id: 'fishing', title: 'Fishing', headings: ['Fishing'] },
	{ id: 'bombs', title: 'Bombs', headings: ['Bombs'] },
	{ id: 'food', title: 'Food and magic', headings: ['Edible Items', 'Consumables'] },
	{ id: 'rings', title: 'Rings', headings: ['Rings'] },
	{ id: 'looks', title: 'Fences, floors and lights', headings: ['Fences', 'Decor', 'Lighting', 'Signs', 'Furniture'] },
];

const NOT_BY_LEVEL = 99;

/** What you know from the start comes first, then what you learn at a low level. */
function learnedAt({ recipe }: Item): number {
	if (recipe === 'Starter') return 0;
	return Number(/Level (\d+)/.exec(recipe ?? '')?.[1] ?? NOT_BY_LEVEL);
}

export const craftGroups: CraftGroup[] = GROUPS.map(({ id, title, headings }) => ({
	id,
	title,
	recipes: items.filter(({ craft }) => craft !== undefined && headings.includes(craft)).sort((a, b) => learnedAt(a) - learnedAt(b)),
}));
