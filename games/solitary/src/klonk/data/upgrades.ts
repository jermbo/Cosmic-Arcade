import type { Rarity } from './numbers.ts';

/** What an upgrade does to its card. A new kind needs code in `klonk/scoring.ts` or `klonk/rules.ts`. */
export type UpgradeEffect =
	/** Coins when the card goes home. */
	| { kind: 'coins'; coins: number }
	/** Multiplies the streak's mult when the card goes home. Sometimes breaks into a plain card. */
	| { kind: 'glass'; factor: number; breakChance: number }
	/** More points when the card goes home, but it never goes on a column. */
	| { kind: 'stone'; points: number }
	/** It goes on either color, and either color goes on it. */
	| { kind: 'wild' }
	/** Sometimes adds mult when the card goes home. */
	| { kind: 'lucky'; chance: number; mult: number };

export interface UpgradeDef {
	name: string;
	rarity: Rarity;
	text: string;
	effect: UpgradeEffect;
}

export const UPGRADES: Record<string, UpgradeDef> = {
	gold: {
		name: 'Gold',
		rarity: 'common',
		text: '+3 Coins when the card goes home.',
		effect: { kind: 'coins', coins: 3 },
	},
	stone: {
		name: 'Stone',
		rarity: 'common',
		text: '+20 points when the card goes home, but it never goes on a column.',
		effect: { kind: 'stone', points: 20 },
	},
	wild: {
		name: 'Wild',
		rarity: 'uncommon',
		text: 'It goes on either color, and either color goes on it.',
		effect: { kind: 'wild' },
	},
	lucky: {
		name: 'Lucky',
		rarity: 'uncommon',
		text: '1 in 5 times it adds +10 mult when it goes home.',
		effect: { kind: 'lucky', chance: 0.2, mult: 10 },
	},
	glass: {
		name: 'Glass',
		rarity: 'rare',
		text: '×2 mult when the card goes home. 1 in 4 times it breaks and becomes a plain card.',
		effect: { kind: 'glass', factor: 2, breakChance: 0.25 },
	},
};
