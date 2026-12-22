// Klonk's numbers. Tune these after play-tests: nothing else in the code holds a number.

export type Rarity = 'common' | 'uncommon' | 'rare';

export const NUMBERS = {
	/** Passes through the stock each table. Drawing is free; turning the stock over ends a pass. */
	passesPerTable: 3,
	/** Score targets: one row for each set, the boss last. A bot with no Charms scores 450 or more on 3 tables in 4. */
	targets: [
		[300, 450, 700],
		[1000, 1500, 2200],
		[3000, 4500, 6500],
	],
	/** In endless, each table's target is the last one times this. */
	endlessGrowth: 1.4,
	/** Coins for a cleared table. */
	basePay: 4,
	bossPay: 6,
	/** Coins for each unused pass at cash out. */
	coinPerPass: 2,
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
	/** A column clear adds this to the streak's mult. (It doubled it once: with passes, that grew into millions.) */
	clearMult: 5,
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
