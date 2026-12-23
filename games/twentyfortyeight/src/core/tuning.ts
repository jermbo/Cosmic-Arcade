/** Every number that changes how a mode feels. Tune here, then run: npm run sim -w twentyfortyeight */
import type { PowerId } from './types.ts';

/** The chance that a new tile is a 4 (otherwise it is a 2). */
export const FOUR_CHANCE = 0.1;
export const START_TILES = 2;
export const UNDOS = 3;
export const PARTY_TILE = 2048;

export const ORDERS = {
	/** Orders open at the same time. */
	open: 2,
	/** What people ask for. The first row with `upTo` above the filled count is used. */
	ladder: [
		{ upTo: 3, values: [8, 16, 32] },
		{ upTo: 6, values: [16, 32, 64] },
		{ upTo: 10, values: [32, 64, 128] },
		{ upTo: 16, values: [64, 128, 256] },
		{ upTo: 24, values: [128, 256, 512] },
		{ upTo: 32, values: [256, 512, 1024] },
		{ upTo: Infinity, values: [512, 1024, 2048] },
	],
	coins: { 8: 1, 16: 1, 32: 1, 64: 2, 128: 3, 256: 5, 512: 10, 1024: 20, 2048: 40 } as Record<number, number>,
};

/** Make each of these tiles to add a row or a column. */
export const GROW_GOALS = [32, 128, 512];

export const FROST = {
	/** Moves between freezes. */
	every: 12,
	/** Never more frozen tiles than this at once. */
	most: 3,
	/** Layers of ice. Later freezes are thicker. */
	layers: [
		{ upToMove: 200, ice: 1 },
		{ upToMove: Infinity, ice: 2 },
	],
};

/** Twins: points are multiplied by this when both boards join in one move. */
export const IN_STEP = 2;

export const POWERS = {
	/** A join that makes this or more earns a power. */
	earnAt: 64,
	/** Powers you can hold, and the tile that opens one more slot. */
	slots: 3,
	extraSlotAt: 512,
	/** One bag of powers, shuffled. When it is empty, a new one is shuffled. */
	bag: ['wild', 'bubble', 'magnet', 'swap'] as PowerId[],
};
