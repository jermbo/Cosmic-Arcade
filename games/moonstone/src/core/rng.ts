/** A small random generator (mulberry32) whose whole state is one number, so a save can keep it. */
export class Rng {
	state: number;

	constructor(state: number) {
		this.state = state >>> 0;
	}

	/** 0 up to, but not including, 1. */
	next(): number {
		this.state = (this.state + 0x6d2b79f5) >>> 0;
		let mixed = this.state;
		mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
		mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
	}

	/** A whole number from 0 up to, but not including, `limit`. */
	below(limit: number): number {
		return Math.floor(this.next() * limit);
	}

	pick<T>(items: readonly T[]): T {
		return items[this.below(items.length)];
	}

	shuffle<T>(items: readonly T[]): T[] {
		const mixed = [...items];
		for (let last = mixed.length - 1; last > 0; last--) {
			const other = this.below(last + 1);
			[mixed[last], mixed[other]] = [mixed[other], mixed[last]];
		}
		return mixed;
	}
}
