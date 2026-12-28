// The numbers of a saved base in a few words, for the cards and for two versions side by side.
import { addUp } from '../engine/cost.ts';
import type { GameData } from '../config/blocks.ts';
import type { Summary } from '../worker/jobs.ts';
import { count, numberText } from './words.ts';

export interface Fact {
	name: string;
	text: string;
	look: '' | 'is-danger' | 'is-warn' | 'is-safe';
}

function standsText({ cost, falls, close }: Summary): string {
	if (!cost.blocks) return 'empty';
	if (falls) return `${numberText(falls)} fall`;
	return close ? 'yes, close' : 'yes';
}

function routeText({ route }: Summary): string {
	if (!route) return 'not set';
	if (!route.arrives) return 'no way in';
	return route.breaks ? `breaks ${route.breaks}` : count(route.steps, 'step');
}

export function factsOf(summary: Summary, data: GameData): Fact[] {
	const { cost, falls, close, route } = summary;
	const amounts = addUp(cost.first, cost.upgrades);
	return [
		{ name: 'Stands', text: standsText(summary), look: falls ? 'is-danger' : close ? 'is-warn' : 'is-safe' },
		{ name: 'Zombie route', text: routeText(summary), look: '' },
		{ name: 'Steps to spare', text: route?.spare === null || !route ? '–' : numberText(Math.floor(route.spare)), look: '' },
		{ name: 'Longest fall', text: route?.drop ? count(route.drop, 'block') : 'none', look: '' },
		{ name: 'Blocks', text: numberText(cost.blocks), look: '' },
		...data.materials.map(({ addName }, material): Fact => ({ name: addName, text: numberText(amounts[material]), look: '' })),
	];
}
