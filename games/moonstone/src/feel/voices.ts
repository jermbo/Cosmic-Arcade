/** Everything that can play in the temple music: the instruments of the game, and some that only fit in music. */
import type { Instrument } from './instruments.ts';
import { INSTRUMENTS } from './instruments.ts';

/** The mouth of a singer that says "oo" or "ah": the pitches it lets through, and how much of each. */
const MOUTH = [
	{ pitch: 420, width: 4, level: 1 },
	{ pitch: 860, width: 6, level: 0.5 },
	{ pitch: 2400, width: 9, level: 0.07 },
];

const choir: Instrument = {
	label: 'Choir',
	text: 'Low voices that sing one vowel',
	shift: 0,
	level: 1.3,
	note(context, out, time, frequency, level, length) {
		const breath = context.createGain();
		const slow = Math.min(1.8, length * 0.35);
		breath.gain.setValueAtTime(0, time);
		breath.gain.linearRampToValueAtTime(level, time + slow);
		breath.gain.setValueAtTime(level, time + Math.max(slow, length * 0.6));
		breath.gain.linearRampToValueAtTime(0, time + length * 1.15);
		breath.connect(out);
		const mouths = MOUTH.map(({ pitch, width, level: share }) => {
			const filter = context.createBiquadFilter();
			filter.type = 'bandpass';
			filter.frequency.value = pitch;
			filter.Q.value = width / 2;
			const gain = context.createGain();
			gain.gain.value = share;
			filter.connect(gain).connect(breath);
			return filter;
		});
		// Three singers, never quite together.
		for (const detune of [-9, 1, 8]) {
			const singer = context.createOscillator();
			singer.type = 'sawtooth';
			singer.frequency.value = frequency;
			singer.detune.value = detune;
			for (const mouth of mouths) singer.connect(mouth);
			singer.start(time);
			singer.stop(time + length * 1.2);
		}
	},
};

const flute: Instrument = {
	label: 'Flute',
	text: 'A wooden flute, far down a hall',
	shift: 0,
	level: 1,
	note(context, out, time, frequency, level, length) {
		const gain = context.createGain();
		gain.gain.setValueAtTime(0, time);
		gain.gain.linearRampToValueAtTime(level, time + 0.16);
		gain.gain.setTargetAtTime(level * 0.7, time + 0.2, 0.4);
		gain.gain.setTargetAtTime(0, time + length * 0.75, length * 0.1);
		gain.connect(out);
		// It starts a bit low, slides up, and only then begins to tremble.
		const tremble = context.createOscillator();
		const depth = context.createGain();
		tremble.frequency.value = 4.6;
		depth.gain.setValueAtTime(0, time);
		depth.gain.linearRampToValueAtTime(frequency * 0.007, time + Math.min(length, 1));
		tremble.connect(depth);
		for (const [times, share] of [[1, 1], [2, 0.16], [3, 0.06]]) {
			const air = context.createOscillator();
			const part = context.createGain();
			air.frequency.setValueAtTime(frequency * times * 0.975, time);
			air.frequency.exponentialRampToValueAtTime(frequency * times, time + 0.12);
			depth.connect(air.frequency);
			part.gain.value = share;
			air.connect(part).connect(gain);
			air.start(time);
			air.stop(time + length * 1.4);
		}
		tremble.start(time);
		tremble.stop(time + length * 1.4);
	},
};

/** A big skin drum, played with a soft hand. Its pitch is its own, not that of the note. `ring` is in seconds. */
const drum = (label: string, deep: number, ring: number, strength: number): Instrument => ({
	label,
	text: 'A big skin drum, played with a soft hand',
	shift: 0,
	level: 1,
	note(context, out, time, _, level) {
		for (const [times, share, long] of [[1, 1, 1], [1.6, 0.4, 0.45], [2.3, 0.18, 0.25]]) {
			const skin = context.createOscillator();
			const gain = context.createGain();
			skin.frequency.setValueAtTime(deep * times * 1.5, time);
			skin.frequency.exponentialRampToValueAtTime(deep * times, time + 0.05);
			gain.gain.setValueAtTime(0, time);
			gain.gain.linearRampToValueAtTime(level * share * strength, time + 0.006);
			gain.gain.exponentialRampToValueAtTime(0.0001, time + ring * long);
			skin.connect(gain).connect(out);
			skin.start(time);
			skin.stop(time + ring + 0.05);
		}
	},
});

export const VOICES = { ...INSTRUMENTS, choir, flute, drum: drum('Drum', 82, 0.6, 1), drumEdge: drum('Edge of the drum', 150, 0.22, 0.45) };
export type VoiceId = keyof typeof VOICES;
