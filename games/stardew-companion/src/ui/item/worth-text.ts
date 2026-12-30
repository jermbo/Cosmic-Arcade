// The words about what a thing is worth.
import type { Way } from '../../core/goods.ts';
import { SKILLS, switchSkill } from '../../core/skills.ts';
import type { Skill } from '../../core/types.ts';
import { goldText } from '../season/plan-text.ts';

/** "3 of gold quality" for a Golden Egg. Nothing for one of normal quality. */
function givesText({ makes, quality }: Way): string | undefined {
	if (makes > 1) return `${makes}${quality ? ` of ${quality} quality` : ''}`;
	return quality && `one of ${quality} quality`;
}

/** What is special about the line: "5 and 1 Coal make one for 60g", "Gives 3 of gold quality" or "Needs 1 Coal". */
export function amountText(way: Way): string | undefined {
	const fuel = way.fuel && `1 ${way.fuel.name}`;
	if (way.needs > 1) return `${way.needs}${fuel ? ` and ${fuel}` : ''} make one for ${goldText(way.gold)}`;
	const gives = givesText(way);
	return gives ? `Gives ${gives}` : fuel && `Needs ${fuel}`;
}

/** The same line, seen from the good: "Gives 3 of gold quality for 855g" or "Sells for 210g". */
export function sourceText(way: Way): string {
	if (way.needs > 1) return amountText(way)!;
	const gives = givesText(way);
	return gives ? `Gives ${gives} for ${goldText(way.gold)}` : `Sells for ${goldText(way.gold)}`;
}

/** "Rancher: 20% more for animal products. Artisan: 40% more for artisan goods. In the game you have Rancher or Artisan, not both." */
export function skillNote(skills: Skill[]): string {
	const facts = skills.map((skill) => `${SKILLS[skill].name}: ${SKILLS[skill].percent - 100}% more ${skill === 'agriculturist' ? '' : 'for '}${SKILLS[skill].raises}.`);
	const rivals = skills.flatMap((one, at) => skills.slice(at + 1).flatMap((other) => (switchSkill([one], other).includes(one) ? [] : [`In the game you have ${SKILLS[one].name} or ${SKILLS[other].name}, not both.`])));
	return [...facts, ...rivals].join(' ');
}

