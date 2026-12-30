// The skills of the player, and the price that they give. The game calls them professions.
import type { Skill } from './types.ts';

export type Skills = { hasTiller: boolean; hasArtisan: boolean };

export const NO_SKILLS: Skills = { hasTiller: false, hasArtisan: false };

/** Whole percents, because 1.1 and 1.4 are not exact in a computer. */
const PERCENT: Record<Skill, number> = { tiller: 110, artisan: 140 };

/** The price with the skills of the player. The game cuts off a part of 1g. */
export function priceWith(gold: number, bonus: Skill | undefined, skills: Skills): number {
	const isOn = bonus === 'tiller' ? skills.hasTiller : bonus === 'artisan' && skills.hasArtisan;
	return bonus && isOn ? Math.floor((gold * PERCENT[bonus]) / 100) : gold;
}

/** Only a Tiller can become an Artisan. So Artisan turns Tiller on, and Tiller off turns Artisan off. */
export function switchSkill({ hasTiller, hasArtisan }: Skills, skill: Skill): Skills {
	if (skill === 'tiller') return { hasTiller: !hasTiller, hasArtisan: hasArtisan && !hasTiller };
	return { hasTiller: hasTiller || !hasArtisan, hasArtisan: !hasArtisan };
}
