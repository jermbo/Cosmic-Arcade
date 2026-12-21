// Klonk's numbers. Tune these after play-tests: nothing else in the code holds a number.

export type Rarity = 'common' | 'uncommon' | 'rare';

export const NUMBERS = {
	/** Stock draws each table. Charms and bosses add or take some. 24 is one full pass of the stock. */
	drawsPerTable: 24,
	/** Score targets: one row for each set, the boss last. */
	targets: [
		[50, 80, 120],
		[200, 300, 420],
		[600, 800, 1100],
	],
	/** In endless, each table's target is the last one times this. */
	endlessGrowth: 1.4,
	/** Coins for a cleared table. */
	basePay: 4,
	bossPay: 6,
	/** Coins for each unused draw at cash out. */
	coinPerDraw: 1,
	/** The pot pays 1 Coin for each step of the target past it (0.1 = each 10%). */
	potStep: 0.1,
	/** The pot pays at most this. */
	potCap: 10,
	/** Coins for all 52 cards home. */
	allHomeBonus: 5,
	/** Coins at the start of a run. */
	startCoins: 0,
	charmSlots: 5,
	trickSlots: 2,
	/** Points a face-down card adds to the streak when it turns up. */
	flipPoints: 2,
	/** A column clear multiplies the streak's mult by this. */
	clearFactor: 2,
	/** Packs on offer in each shop. */
	packsInShop: 3,
	/** A Charm sells for this share of its price, rounded down. */
	sellRate: 0.5,
	/** What a Charm is worth, for selling. */
	charmPrice: { common: 4, uncommon: 6, rare: 8 } as Record<Rarity, number>,
	/** How often each rarity shows in a Small or Big pack. */
	packOdds: { common: 65, uncommon: 28, rare: 7 } as Record<Rarity, number>,
	/** How often each rarity shows in a Foil pack. */
	foilOdds: { common: 0, uncommon: 70, rare: 30 } as Record<Rarity, number>,
	/** Tables in a run before endless. 3 sets of 3. */
	runTables: 9,
	/** Every this many tables, a boss. */
	bossEvery: 3,
};
