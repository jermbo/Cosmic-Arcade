/** What gold can buy, and what each level gives. Tune prices here. */

export interface Upgrade {
	name: string;
	/** One entry for each level. Level 0 is what you start with. */
	levels: readonly { value: number; price: number }[];
	/** Says what the next level gives. */
	tells: (value: number) => string;
}

export const UPGRADES = {
	lantern: {
		name: 'A bigger lantern',
		levels: [{ value: 100, price: 0 }, { value: 130, price: 70 }, { value: 165, price: 150 }],
		tells: (value) => `Holds ${value} oil`,
	},
	blade: {
		name: 'A better blade',
		levels: [{ value: 5, price: 0 }, { value: 7, price: 80 }, { value: 9, price: 170 }],
		tells: (value) => `Strikes for ${value}`,
	},
	shelves: {
		name: 'More shelves',
		levels: [{ value: 5, price: 0 }, { value: 8, price: 50 }, { value: 12, price: 110 }],
		tells: (value) => `Keeps ${value} things for another night`,
	},
} as const satisfies Record<string, Upgrade>;

export type UpgradeId = keyof typeof UPGRADES;
export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];
export type Levels = Record<UpgradeId, number>;

export const upgradeOf = (id: UpgradeId): Upgrade => UPGRADES[id];
export const valueOf = (levels: Levels, id: UpgradeId) => upgradeOf(id).levels[levels[id]].value;
/** The next level, or nothing when it is already the best. */
export const nextLevel = (levels: Levels, id: UpgradeId) => upgradeOf(id).levels.at(levels[id] + 1);
