/** A small seeded random (mulberry32). It takes a state and gives back the next one. */
export function roll(state: number): { value: number; state: number } {
	const next = (state + 0x6d2b79f5) | 0;
	let t = Math.imul(next ^ (next >>> 15), 1 | next);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, state: next };
}

/** A handle that keeps the state while a move is worked out. */
export class Dice {
	state: number;

	constructor(state: number) {
		this.state = state;
	}

	next(): number {
		const r = roll(this.state);
		this.state = r.state;
		return r.value;
	}

	pick<T>(list: readonly T[]): T {
		return list[Math.floor(this.next() * list.length)];
	}

	shuffle<T>(list: readonly T[]): T[] {
		const out = [...list];
		for (let i = out.length - 1; i > 0; i--) {
			const j = Math.floor(this.next() * (i + 1));
			[out[i], out[j]] = [out[j], out[i]];
		}
		return out;
	}
}
