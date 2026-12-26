// The instruments. Each one plays a single soft note, with no harsh attack.
import { fade, filter, tone } from './studio.ts';

type Voice = (studio: BaseAudioContext, frequency: number) => void;

export const NOTE_SECONDS = 1.9;

/** A calm electric piano: two strings a hair apart, a felt hammer, and a bright part that fades first. */
const keys: Voice = (studio, frequency) => {
	const warm = filter(studio, 'lowpass', 3200);
	warm.connect(studio.destination);
	for (const [detune, level] of [[-2.5, 0.55], [2.5, 0.45]]) {
		const string = tone(studio, 'sine', frequency, 0, NOTE_SECONDS);
		string.detune.value = detune;
		for (const [ratio, depth, life] of [[1, 1.25, 0.9], [3, 0.22, 0.35], [7, 0.12, 0.09]]) {
			const bend = studio.createGain();
			bend.gain.setValueAtTime(frequency * depth, 0);
			bend.gain.exponentialRampToValueAtTime(frequency * 0.015, life);
			tone(studio, 'sine', frequency * ratio, 0, NOTE_SECONDS).connect(bend).connect(string.frequency);
		}
		string.connect(fade(studio, 0, level, 0.005, NOTE_SECONDS)).connect(warm);
	}
	tone(studio, 'sine', frequency / 2, 0, 0.5).connect(fade(studio, 0, 0.12, 0.01, 0.5)).connect(warm);
	tone(studio, 'triangle', 190, 0, 0.05).connect(fade(studio, 0, 0.1, 0.003, 0.05)).connect(warm);
};

/** A thumb piano: the tine settles into its pitch, and the wooden box answers. */
const kalimba: Voice = (studio, frequency) => {
	const warm = filter(studio, 'lowpass', 3600);
	warm.connect(studio.destination);
	const tine = tone(studio, 'sine', frequency, 0, 1.4);
	tine.frequency.setValueAtTime(frequency * 1.014, 0);
	tine.frequency.exponentialRampToValueAtTime(frequency, 0.045);
	tine.connect(fade(studio, 0, 1, 0.004, 1.4)).connect(warm);
	tone(studio, 'sine', frequency * 2.004, 0, 0.5).connect(fade(studio, 0, 0.1, 0.004, 0.5)).connect(warm);
	tone(studio, 'sine', frequency * 5.4, 0, 0.14).connect(fade(studio, 0, 0.09, 0.003, 0.14)).connect(warm);
	tone(studio, 'sine', 210, 0, 0.09).connect(fade(studio, 0, 0.2, 0.004, 0.09)).connect(warm);
};

/** A small marimba: a soft mallet on rosewood, with a tube below it that hums a little longer. */
const wood: Voice = (studio, frequency) => {
	const warm = filter(studio, 'lowpass', 2800);
	warm.connect(studio.destination);
	tone(studio, 'sine', frequency, 0, 0.75).connect(fade(studio, 0, 1, 0.004, 0.75)).connect(warm);
	tone(studio, 'sine', frequency * 3.93, 0, 0.12).connect(fade(studio, 0, 0.24, 0.003, 0.12)).connect(warm);
	tone(studio, 'sine', frequency * 9.2, 0, 0.04).connect(fade(studio, 0, 0.07, 0.002, 0.04)).connect(warm);
	tone(studio, 'triangle', frequency / 2, 0, 0.3).connect(fade(studio, 0, 0.08, 0.012, 0.3)).connect(warm);
};

export const INSTRUMENTS = { keys, kalimba, wood };
export type Instrument = keyof typeof INSTRUMENTS;
