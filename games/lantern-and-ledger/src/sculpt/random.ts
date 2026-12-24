/** Seeded random numbers, so the room looks the same on every visit. */
export interface Random {
	/** A number from 0 to 1. */
	next(): number;
	between(low: number, high: number): number;
	/** A number from -amount to +amount. */
	around(amount: number): number;
	chance(odds: number): boolean;
	pick<Item>(list: readonly Item[]): Item;
}

export function createRandom(seed: number): Random {
	let state = seed >>> 0;
	const next = () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
	};
	return {
		next,
		between: (low, high) => low + next() * (high - low),
		around: (amount) => (next() * 2 - 1) * amount,
		chance: (odds) => next() < odds,
		pick: (list) => list[Math.floor(next() * list.length)],
	};
}

/** Soft patches over a surface, from 0 to 1. Used for moss, damp and wear. */
export function patches(x: number, y: number, z: number, scale = 1): number {
	const wave =
		Math.sin(x * 1.7 * scale + y * 0.6 + 1.3) +
		Math.sin(z * 2.1 * scale - x * 0.8 + 4.1) +
		Math.sin((x + z) * 3.3 * scale + y * 2.4) * 0.6 +
		Math.sin((x - z) * 5.1 * scale - y * 3.1) * 0.4;
	return Math.min(1, Math.max(0, wave / 6 + 0.5));
}
