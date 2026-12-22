/** A number from 0 up to 1. It moves the seed in `owner`, so a game replays the same way. */
export function random(owner: { seed: number }): number {
	owner.seed = (owner.seed + 0x6d2b79f5) >>> 0;
	let t = owner.seed;
	t = Math.imul(t ^ (t >>> 15), t | 1);
	t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randomBetween(owner: { seed: number }, low: number, high: number): number {
	return low + random(owner) * (high - low);
}

export function pickOne<T>(owner: { seed: number }, list: readonly T[]): T {
	return list[Math.floor(random(owner) * list.length)];
}
