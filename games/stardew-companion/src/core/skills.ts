// The skills of the player, and the price that they give. The game calls them professions.
import type { Skill } from './types.ts';

export type Skills = readonly Skill[];

type SkillFacts = {
	name: string;
	/** What it does to a price, or to the growing speed. A whole number, because 1.1 and 1.4 are not exact in a computer. */
	percent: number;
	raises: string;
	/** The skill that you pick first in the game. */
	needs?: Skill;
	/** The game makes you choose between the two. */
	rival?: Skill;
	/** It counts in place of the skill that it needs, and not on top of it. */
	isInPlace?: boolean;
};

/** Each page shows them in this order. */
export const SKILLS: Record<Skill, SkillFacts> = {
	tiller: { name: 'Tiller', percent: 110, raises: 'crops', rival: 'rancher' },
	rancher: { name: 'Rancher', percent: 120, raises: 'animal products', rival: 'tiller' },
	blacksmith: { name: 'Blacksmith', percent: 150, raises: 'metal bars', rival: 'gemologist' },
	gemologist: { name: 'Gemologist', percent: 130, raises: 'gems and minerals', rival: 'blacksmith' },
	fisher: { name: 'Fisher', percent: 125, raises: 'fish' },
	angler: { name: 'Angler', percent: 150, raises: 'fish', needs: 'fisher', isInPlace: true },
	tapper: { name: 'Tapper', percent: 125, raises: 'syrup' },
	artisan: { name: 'Artisan', percent: 140, raises: 'artisan goods', needs: 'tiller', rival: 'agriculturist' },
	agriculturist: { name: 'Agriculturist', percent: 110, raises: 'growing speed', needs: 'tiller', rival: 'artisan' },
};

export const SKILL_IDS = Object.keys(SKILLS) as Skill[];

/** The skills of the player that change this price. */
function activeBonuses(bonuses: Skill[] = [], skills: Skills): Skill[] {
	const active = bonuses.filter((skill) => skills.includes(skill));
	return active.filter((skill) => !active.some((other) => SKILLS[other].isInPlace && SKILLS[other].needs === skill));
}

/** The price with the skills of the player. The game cuts off a part of 1g. */
export function priceWith(gold: number, bonuses: Skill[] | undefined, skills: Skills): number {
	const active = activeBonuses(bonuses, skills);
	return Math.floor(active.reduce((price, skill) => price * SKILLS[skill].percent, gold) / 100 ** active.length);
}

/** A skill brings the one that it needs, and sends its rivals away. Without a skill, the ones that need it go too. */
export function switchSkill(skills: Skills, skill: Skill): Skill[] {
	if (skills.includes(skill)) return withoutSkill(skills, skill);
	const { needs, rival } = SKILLS[skill];
	const before = needs && !skills.includes(needs) ? switchSkill(skills, needs) : skills;
	return inOrder([...(rival ? withoutSkill(before, rival) : before), skill]);
}

const withoutSkill = (skills: Skills, gone: Skill): Skill[] => skills.filter((skill) => skill !== gone && SKILLS[skill].needs !== gone);

export const inOrder = (skills: Iterable<Skill>): Skill[] => {
	const wanted = new Set(skills);
	return SKILL_IDS.filter((skill) => wanted.has(skill));
};

/** The skills that raise one of these prices. */
export const skillsFor = (prices: { bonuses?: Skill[] }[]): Skill[] => inOrder(prices.flatMap(({ bonuses }) => bonuses ?? []));
