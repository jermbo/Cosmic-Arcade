/**
 * The instruments. Every note in the game, the music included, plays on the one that is picked.
 * Each is a few soft Web Audio tones. To add one, add an entry: the lab shows it by itself.
 *
 * To keep them easy on the ear for a long game: no hard attacks, a low-pass on each note, quiet overtones.
 */

export interface Instrument {
	label: string;
	text: string;
	/** Semitones from the written note to where this instrument sounds best. */
	shift: number;
	/** Evens out how loud the instruments are. */
	level: number;
	note: (context: BaseAudioContext, out: AudioNode, time: number, frequency: number, level: number, length: number) => void;
}

interface Tone {
	time: number;
	frequency: number;
	level: number;
	length: number;
	attack?: number;
	type?: OscillatorType;
	detune?: number;
}

function envelope(context: BaseAudioContext, { time, level, length, attack = 0.005 }: Tone): GainNode {
	const gain = context.createGain();
	gain.gain.setValueAtTime(0, time);
	gain.gain.linearRampToValueAtTime(level, time + attack);
	gain.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(attack + 0.02, length));
	return gain;
}

function tone(context: BaseAudioContext, out: AudioNode, options: Tone): OscillatorNode {
	const oscillator = context.createOscillator();
	oscillator.type = options.type ?? 'sine';
	oscillator.frequency.value = options.frequency;
	oscillator.detune.value = options.detune ?? 0;
	oscillator.connect(envelope(context, options)).connect(out);
	oscillator.start(options.time);
	oscillator.stop(options.time + options.length + 0.1);
	return oscillator;
}

function lowpass(context: BaseAudioContext, out: AudioNode, frequency: number): BiquadFilterNode {
	const filter = context.createBiquadFilter();
	filter.type = 'lowpass';
	filter.frequency.value = frequency;
	filter.Q.value = 0.5;
	filter.connect(out);
	return filter;
}

export const INSTRUMENTS = {
	nightKeys: {
		label: 'Night keys',
		text: 'A warm electric piano',
		shift: 0,
		level: 1,
		note(context, out, time, frequency, level, length) {
			const warm = lowpass(context, out, 2100);
			const body = tone(context, warm, { time, frequency, level, length, attack: 0.006 });
			// The brightness at the start of the note: a second tone that bends the first, and fades fast.
			const bend = context.createOscillator();
			const depth = context.createGain();
			bend.frequency.value = frequency;
			depth.gain.setValueAtTime(frequency * 1.3, time);
			depth.gain.exponentialRampToValueAtTime(frequency * 0.04, time + 0.6);
			bend.connect(depth).connect(body.frequency);
			bend.start(time);
			bend.stop(time + length + 0.1);
			tone(context, out, { time, frequency: frequency * 2, level: level * 0.1, length: 0.25, attack: 0.004 });
		},
	},
	stoneBars: {
		label: 'Stone bars',
		text: 'Slabs of rock, tapped with a soft mallet',
		shift: 0,
		level: 1.2,
		note(context, out, time, frequency, level, length) {
			const soft = lowpass(context, out, 3000);
			tone(context, soft, { time, frequency, level, length: Math.min(length, 0.7), attack: 0.003 });
			tone(context, soft, { time, frequency: frequency * 2.76, level: level * 0.3, length: 0.14, attack: 0.002 });
			tone(context, soft, { time, frequency: frequency * 5.4, level: level * 0.1, length: 0.05, attack: 0.002 });
			tone(context, soft, { time, frequency: frequency / 2, level: level * 0.25, length: 0.16, type: 'triangle' });
		},
	},
	singingBowl: {
		label: 'Singing bowl',
		text: 'Slow metal that hums and sways',
		shift: -12,
		level: 0.8,
		note(context, out, time, frequency, level, length) {
			const soft = lowpass(context, out, 2600);
			const ring = length * 2.2;
			tone(context, soft, { time, frequency, level: level * 0.7, length: ring, attack: 0.03 });
			// Two tones very close together make the slow sway.
			tone(context, soft, { time, frequency: frequency * 1.004, level: level * 0.6, length: ring, attack: 0.05 });
			tone(context, soft, { time, frequency: frequency * 2.71, level: level * 0.2, length: ring * 0.6, attack: 0.02 });
			tone(context, soft, { time, frequency: frequency * 5.1, level: level * 0.05, length: ring * 0.25, attack: 0.01 });
		},
	},
	kalimba: {
		label: 'Kalimba',
		text: 'A thumb piano with a soft pluck',
		shift: 0,
		level: 1.2,
		note(context, out, time, frequency, level, length) {
			const soft = lowpass(context, out, 3400);
			const body = tone(context, soft, { time, frequency, level, length: Math.min(length, 1.1), attack: 0.003 });
			body.frequency.setValueAtTime(frequency * 1.012, time);
			body.frequency.exponentialRampToValueAtTime(frequency, time + 0.03);
			tone(context, soft, { time, frequency: frequency * 2, level: level * 0.1, length: 0.3 });
			tone(context, soft, { time, frequency: frequency * 6.1, level: level * 0.09, length: 0.06, attack: 0.002 });
		},
	},
	glassHarp: {
		label: 'Glass harp',
		text: 'A wet finger on the rim of a glass',
		shift: 0,
		level: 0.95,
		note(context, out, time, frequency, level, length) {
			const soft = lowpass(context, out, 2800);
			const ring = length * 1.3;
			tone(context, soft, { time, frequency, level: level * 0.8, length: ring, attack: 0.06, detune: -4 });
			tone(context, soft, { time, frequency, level: level * 0.5, length: ring, attack: 0.09, detune: 5 });
			tone(context, soft, { time, frequency: frequency * 2, level: level * 0.12, length: ring * 0.6, attack: 0.05 });
		},
	},
	harp: {
		label: 'Harp',
		text: 'Plucked strings, round and close',
		shift: 0,
		level: 1.3,
		note(context, out, time, frequency, level, length) {
			// A string starts bright and gets darker as it rings.
			const string = lowpass(context, out, 3200);
			string.frequency.setValueAtTime(Math.min(5000, frequency * 7), time);
			string.frequency.exponentialRampToValueAtTime(Math.max(300, frequency * 1.2), time + 0.45);
			const ring = Math.min(length * 1.2, 2.2);
			tone(context, string, { time, frequency, level: level * 0.8, length: ring, attack: 0.004, type: 'triangle' });
			tone(context, string, { time, frequency, level: level * 0.16, length: ring * 0.5, attack: 0.004, type: 'sawtooth', detune: 4 });
		},
	},
	celesta: {
		label: 'Celesta',
		text: 'A small music box in the next room',
		shift: 0,
		level: 1.05,
		note(context, out, time, frequency, level, length) {
			const soft = lowpass(context, out, 3000);
			tone(context, soft, { time, frequency, level, length, attack: 0.004 });
			tone(context, soft, { time, frequency: frequency * 2, level: level * 0.2, length: length * 0.5, attack: 0.004 });
			tone(context, soft, { time, frequency: frequency * 4, level: level * 0.1, length: length * 0.2, attack: 0.003 });
		},
	},
	tongueDrum: {
		label: 'Tongue drum',
		text: 'A steel drum, deep and round',
		shift: -12,
		level: 1.2,
		note(context, out, time, frequency, level, length) {
			const soft = lowpass(context, out, 1800);
			tone(context, soft, { time, frequency, level, length: length * 1.3, attack: 0.005 });
			tone(context, soft, { time, frequency: frequency * 2, level: level * 0.22, length: length * 0.6, attack: 0.005 });
			tone(context, soft, { time, frequency: frequency * 3, level: level * 0.08, length: length * 0.3, attack: 0.004 });
		},
	},
} satisfies Record<string, Instrument>;

export type InstrumentId = keyof typeof INSTRUMENTS;
