/**
 * Draws the sounds of real stones, sample by sample. No notes: every sound is made of small hits.
 *
 * A stone that is hit rings for only a few hundredths of a second, at pitches that do not form a
 * chord. A crack is a very short burst of noise with small hits after it. Pebbles are many small hits.
 * This file has no Web Audio, so it also runs in Node.
 */

export type StoneSound = 'click' | 'swap' | 'blocked' | 'land' | 'crack' | 'rubble' | 'rumble' | 'boom' | 'grind' | 'chink';

type Random = () => number;

interface Hit {
	at: number;
	/** The lowest pitch, in Hz. Big stones are low. */
	pitch: number;
	level: number;
	/** Seconds until the ring is almost gone. */
	length: number;
}

/** The pitches a lump of stone rings at, times its lowest one. */
const STONE_RATIOS = [1, 1.47, 2.09, 2.56, 3.39, 4.11];
const SILENT = 0.001;
/** How fast a ring of `length` seconds fades: down to a thousandth at the end. */
const FADE = Math.log(1 / SILENT);
const PEAK = 0.9;

class Canvas {
	readonly samples: Float32Array<ArrayBuffer>;
	readonly rate: number;
	readonly random: Random;

	constructor(seconds: number, rate: number, random: Random) {
		this.samples = new Float32Array(Math.ceil(seconds * rate));
		this.rate = rate;
		this.random = random;
	}

	between(low: number, high: number) {
		return low + (high - low) * this.random();
	}

	ring(at: number, pitch: number, level: number, length: number) {
		const start = Math.floor(at * this.rate);
		const end = Math.min(this.samples.length, start + Math.ceil(length * this.rate));
		for (let index = Math.max(0, start); index < end; index++) {
			const time = (index - start) / this.rate;
			this.samples[index] += level * Math.exp((-FADE * time) / length) * Math.sin(2 * Math.PI * pitch * time);
		}
	}

	/** Noise between two pitches. `shape` gives its loudness from 0 to 1 along its length. */
	noise(at: number, length: number, level: number, low: number, high: number, shape: (part: number) => number) {
		const start = Math.floor(at * this.rate);
		const count = Math.min(this.samples.length - start, Math.ceil(length * this.rate));
		const lowShare = 1 - Math.exp((-2 * Math.PI * low) / this.rate);
		const highShare = 1 - Math.exp((-2 * Math.PI * high) / this.rate);
		// Smoothed twice, so it is rough but never a hiss.
		let smooth = 0;
		let belowHigh = 0;
		let belowLow = 0;
		for (let index = 0; index < count; index++) {
			smooth += highShare * (this.random() * 2 - 1 - smooth);
			belowHigh += highShare * (smooth - belowHigh);
			belowLow += lowShare * (belowHigh - belowLow);
			this.samples[start + index] += level * shape(index / count) * (belowHigh - belowLow);
		}
	}

	hit({ at, pitch, level, length }: Hit) {
		STONE_RATIOS.forEach((ratio, index) => {
			const share = this.between(0.5, 1) / (1 + index * 0.7);
			this.ring(at, pitch * ratio * this.between(0.96, 1.04), level * share, length / (1 + index * 0.45));
		});
		// The touch itself: a tick of noise.
		this.noise(at, 0.004, level * 1.2, pitch, 7000, (part) => (1 - part) ** 2);
	}

	/** Small stones that fall: many at first, then fewer and softer. */
	pebbles(at: number, seconds: number, count: number, level: number, lowest: number, highest: number) {
		for (let index = 0; index < count; index++) {
			const part = this.random() ** 1.8;
			this.hit({ at: at + part * seconds, pitch: this.between(lowest, highest), level: level * (1 - part * 0.8) * this.between(0.3, 1), length: this.between(0.02, 0.05) });
		}
	}

	/** Stone over stone: rough noise with a shaky loudness, and small catches. */
	scrape(at: number, seconds: number, level: number, low: number, high: number) {
		const steps = Array.from({ length: Math.ceil(seconds * 90) + 2 }, () => this.between(0.15, 1) ** 2);
		this.noise(at, seconds, level, low, high, (part) => {
			const place = part * (steps.length - 2);
			const step = Math.floor(place);
			const shake = steps[step] + (steps[step + 1] - steps[step]) * (place - step);
			return shake * Math.sin(Math.PI * part) ** 0.6;
		});
	}

	/** Same loudness for all, and no click at the end. */
	finish(): Float32Array<ArrayBuffer> {
		const { samples } = this;
		const peak = samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0) || 1;
		const tail = Math.min(samples.length, Math.floor(this.rate * 0.02));
		for (let index = 0; index < samples.length; index++) samples[index] *= (PEAK / peak) * Math.min(1, (samples.length - index) / tail);
		return samples;
	}
}

const fall = (part: number) => (1 - part) ** 3;

const RECIPES: Record<StoneSound, { seconds: number; draw: (canvas: Canvas) => void }> = {
	/** A small stone put down: buttons. */
	click: { seconds: 0.12, draw: (canvas) => canvas.hit({ at: 0, pitch: canvas.between(820, 980), level: 1, length: 0.06 }) },
	/** A slide, and the two stones settle. */
	swap: {
		seconds: 0.4,
		draw(canvas) {
			canvas.scrape(0, 0.22, 6, 250, 1300);
			canvas.hit({ at: 0.2, pitch: canvas.between(500, 560), level: 0.8, length: 0.09 });
			canvas.hit({ at: 0.225, pitch: canvas.between(640, 720), level: 0.5, length: 0.07 });
		},
	},
	/** It is stuck: two dull knocks. */
	blocked: {
		seconds: 0.4,
		draw(canvas) {
			canvas.hit({ at: 0, pitch: 230, level: 1, length: 0.11 });
			canvas.hit({ at: 0.13, pitch: 205, level: 0.8, length: 0.12 });
		},
	},
	/** One stone lands on another. */
	land: {
		seconds: 0.25,
		draw(canvas) {
			canvas.hit({ at: 0, pitch: canvas.between(330, 460), level: 1, length: canvas.between(0.08, 0.11) });
			canvas.ring(0, 125, 0.7, 0.13);
			// It rocks once before it is still.
			canvas.hit({ at: canvas.between(0.035, 0.06), pitch: canvas.between(480, 640), level: 0.22, length: 0.05 });
		},
	},
	/** A stone splits. */
	crack: {
		seconds: 0.45,
		draw(canvas) {
			canvas.noise(0, 0.035, 3.2, 500, 6000, fall);
			canvas.hit({ at: 0, pitch: canvas.between(420, 540), level: 1, length: 0.12 });
			canvas.ring(0, 140, 0.9, 0.18);
			for (let index = 0; index < 5; index++) canvas.noise(canvas.between(0.02, 0.13), 0.012, canvas.between(0.7, 1.8), 900, 6000, fall);
		},
	},
	/** The broken parts fall. */
	rubble: { seconds: 0.8, draw: (canvas) => canvas.pebbles(0, 0.65, 26, 1, 650, 2400) },
	/** Something heavy rolls past: the comet. */
	rumble: {
		seconds: 1,
		draw(canvas) {
			canvas.scrape(0, 0.8, 6, 80, 420);
			canvas.pebbles(0.1, 0.8, 20, 0.45, 350, 1100);
		},
	},
	/** A wall comes down: the supernova. */
	boom: {
		seconds: 1.8,
		draw(canvas) {
			canvas.noise(0, 0.7, 5, 60, 420, fall);
			canvas.ring(0, 92, 1.5, 0.7);
			canvas.ring(0, 143, 0.8, 0.45);
			canvas.noise(0, 0.05, 2, 500, 5000, fall);
			canvas.pebbles(0.12, 1.4, 44, 0.6, 400, 1700);
		},
	},
	/** A heavy door of stone: moving between screens. */
	grind: {
		seconds: 0.75,
		draw(canvas) {
			canvas.scrape(0, 0.6, 4, 110, 650);
			canvas.hit({ at: 0.58, pitch: 190, level: 0.7, length: 0.14 });
		},
	},
	/** Two small crystals touch: a special is made, coins. */
	chink: {
		seconds: 0.5,
		draw(canvas) {
			canvas.hit({ at: 0, pitch: 1450, level: 0.8, length: 0.2 });
			canvas.hit({ at: 0.09, pitch: 1930, level: 1, length: 0.32 });
		},
	},
};

export const STONE_SOUNDS = Object.keys(RECIPES) as StoneSound[];

export function drawStoneSound(name: StoneSound, rate: number, random: Random = Math.random): Float32Array<ArrayBuffer> {
	const { seconds, draw } = RECIPES[name];
	const canvas = new Canvas(seconds, rate, random);
	draw(canvas);
	return canvas.finish();
}
