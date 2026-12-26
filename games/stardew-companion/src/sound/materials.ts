// What things are made of. Each one is a small physical model: the tones that the thing rings at, or grain through a moving filter.
import { fade, filter, grain, tone } from './studio.ts';

// A phone speaker plays little below 250 Hz, so even the dull things have a part above it.
type Build = (studio: BaseAudioContext) => void;
/** A tone the thing rings at: pitch in Hz, level, and how long it rings. */
type Ring = [frequency: number, level: number, length: number];

/** No two knocks are the same, so each take is a little different. */
const about = (value: number, spread = 0.04) => value * (1 + (Math.random() * 2 - 1) * spread);

function knock(studio: BaseAudioContext, rings: Ring[], time = 0, level = 1) {
	const soft = filter(studio, 'lowpass', 5200);
	soft.connect(studio.destination);
	for (const [frequency, part, length] of rings) tone(studio, 'sine', about(frequency), time, length).connect(fade(studio, time, level * about(part, 0.15), 0.0025, length)).connect(soft);
}

/** A tone that slides, such as a drop or a bird. */
function slide(studio: BaseAudioContext, from: number, to: number, time: number, length: number, level = 1) {
	const voice = tone(studio, 'sine', from, time, length);
	voice.frequency.setValueAtTime(about(from), time);
	voice.frequency.exponentialRampToValueAtTime(about(to), time + length * 0.8);
	voice.connect(fade(studio, time, level, Math.min(0.012, length / 4), length)).connect(studio.destination);
}

/** Something light that moves over something else. `swell` is where it is loudest, from 0 to 1. */
function brush(studio: BaseAudioContext, from: number, to: number, time: number, length: number, level = 1, swell = 0.4) {
	const band = filter(studio, 'bandpass', from, 0.9);
	band.frequency.setValueAtTime(about(from), time);
	band.frequency.exponentialRampToValueAtTime(about(to), time + length);
	const gain = studio.createGain();
	gain.gain.setValueAtTime(0.0001, time);
	gain.gain.exponentialRampToValueAtTime(level, time + length * swell);
	gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
	grain(studio, time, length).connect(band).connect(filterOut(studio, 3800)).connect(gain).connect(studio.destination);
}

const filterOut = (studio: BaseAudioContext, frequency: number) => filter(studio, 'lowpass', frequency);

const many = (count: number, make: (at: number) => void) => Array.from({ length: count }, (_, at) => make(at));

export const MATERIALS = {
	/** A finger on a wooden board. */
	touch: (studio) => knock(studio, [[520, 1, 0.035], [1180, 0.25, 0.018]]),
	wood: (studio) => knock(studio, [[310, 1, 0.085], [742, 0.5, 0.055], [1390, 0.2, 0.03]]),
	stone: (studio) => {
		knock(studio, [[930, 1, 0.04], [1710, 0.6, 0.03], [2480, 0.3, 0.02]]);
		knock(studio, [[1040, 1, 0.03], [1890, 0.5, 0.02]], about(0.055, 0.2), 0.4);
	},
	metal: (studio) => knock(studio, [[784, 1, 0.5], [1290, 0.45, 0.32], [2210, 0.28, 0.2], [3340, 0.12, 0.09]]),
	crystal: (studio) => {
		knock(studio, [[1318, 1, 0.7], [2637, 0.25, 0.35], [3920, 0.08, 0.16]]);
		knock(studio, [[1976, 1, 0.6], [3951, 0.15, 0.2]], 0.07, 0.45);
	},
	coin: (studio) => {
		knock(studio, [[1190, 1, 0.22], [2380, 0.35, 0.14], [3120, 0.2, 0.08]]);
		knock(studio, [[1590, 1, 0.42], [3180, 0.3, 0.2]], 0.075, 0.8);
	},
	/** Something small falls in the pond. */
	water: (studio) => {
		slide(studio, 330, 920, 0, 0.11);
		slide(studio, 520, 1240, about(0.13, 0.15), 0.07, 0.4);
		brush(studio, 900, 420, 0.02, 0.3, 0.22, 0.2);
	},
	leaf: (studio) => {
		many(5, (at) => brush(studio, about(2100, 0.3), about(1500, 0.3), at * 0.045 + Math.random() * 0.02, about(0.075, 0.3), about(0.75, 0.3), 0.3));
	},
	cloth: (studio) => brush(studio, 520, 980, 0, 0.24, 1, 0.35),
	/** A bowl put down on the table. */
	bowl: (studio) => {
		knock(studio, [[468, 1, 0.16], [1010, 0.5, 0.11], [1660, 0.22, 0.07]]);
		knock(studio, [[468, 1, 0.1], [1010, 0.4, 0.06]], 0.085, 0.3);
	},
	/** An egg, or a round fruit, in the palm of a hand. */
	round: (studio) => {
		slide(studio, 460, 235, 0, 0.12);
		knock(studio, [[690, 0.25, 0.04]]);
	},
	book: (studio) => {
		slide(studio, 290, 150, 0, 0.13);
		knock(studio, [[455, 0.5, 0.06], [880, 0.16, 0.03]]);
		brush(studio, 1500, 2300, 0.02, 0.12, 0.45, 0.5);
	},
	/** Seeds in a paper bag. */
	seeds: (studio) => {
		many(9, (at) => knock(studio, [[about(1750, 0.25), 1, 0.014], [about(2700, 0.2), 0.3, 0.008]], at * 0.021 + Math.random() * 0.012, 0.35 + Math.random() * 0.65));
	},
	/** A page that slides over another one. */
	page: (studio) => brush(studio, 900, 1900, 0, 0.34, 1, 0.45),
	/** A page of the calendar comes off. */
	tear: (studio) => {
		many(11, (at) => brush(studio, 1100 + at * 90, 1500 + at * 90, at * 0.02, 0.05, 0.35 + at * 0.05, 0.25));
		brush(studio, 1500, 600, 0.22, 0.34, 0.5, 0.2);
	},
	/** A rubber stamp comes down on paper. */
	stamp: (studio) => {
		slide(studio, 260, 110, 0, 0.12);
		knock(studio, [[430, 0.75, 0.06], [905, 0.35, 0.035], [1500, 0.12, 0.02]]);
		brush(studio, 700, 500, 0, 0.07, 0.3, 0.1);
	},
	/** Something drops in a cloth bag. */
	bag: (studio) => {
		slide(studio, 380, 190, 0, 0.11);
		brush(studio, 600, 380, 0.01, 0.16, 0.5, 0.15);
	},
	/** The tip of a pencil. */
	pencil: (studio) => {
		brush(studio, 1900, 2500, 0, 0.045, 0.8, 0.25);
		knock(studio, [[640, 1, 0.022]], 0, 0.5);
	},
	bird: (studio) => {
		many(3, (at) => slide(studio, 2050 + at * 160, 2700 + at * 120, at * 0.105, 0.075, at === 1 ? 0.6 : 1));
	},
	owl: (studio) => {
		slide(studio, 372, 350, 0, 0.2, 0.7);
		slide(studio, 392, 340, 0.3, 0.5);
	},
	wind: (studio) => brush(studio, 420, 760, 0, 1.3, 1, 0.45),
} satisfies Record<string, Build>;

export type Material = keyof typeof MATERIALS;

/** How long the longest one of them is. */
export const MATERIAL_SECONDS = 1.35;
