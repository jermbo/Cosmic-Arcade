// The instruments. Each one is a few Web Audio nodes, soft and short, with no harsh attack.

/** Plays one note at a time (in seconds) into `out`. */
export type Voice = (context: BaseAudioContext, out: AudioNode, time: number, frequency: number, level: number, length: number) => void;

function envelope(context: BaseAudioContext, time: number, level: number, attack: number, length: number): GainNode {
	const gain = context.createGain();
	gain.gain.setValueAtTime(0, time);
	gain.gain.linearRampToValueAtTime(level, time + attack);
	gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
	return gain;
}

function tone(context: BaseAudioContext, type: OscillatorType, frequency: number, time: number, length: number): OscillatorNode {
	const oscillator = context.createOscillator();
	oscillator.type = type;
	oscillator.frequency.value = frequency;
	oscillator.start(time);
	oscillator.stop(time + length + 0.05);
	return oscillator;
}

export function lowpass(context: BaseAudioContext, frequency: number): BiquadFilterNode {
	const filter = context.createBiquadFilter();
	filter.type = 'lowpass';
	filter.frequency.value = frequency;
	filter.Q.value = 0.4;
	return filter;
}

/** A calm electric piano: one tone bends another, and the bright part fades first. */
const keys: Voice = (context, out, time, frequency, level, length) => {
	const body = tone(context, 'sine', frequency, time, length);
	for (const [ratio, depth, life] of [[1, 1.1, 0.7], [7, 0.16, 0.12]]) {
		const bend = context.createGain();
		bend.gain.setValueAtTime(frequency * depth, time);
		bend.gain.exponentialRampToValueAtTime(frequency * 0.02, time + length * life);
		tone(context, 'sine', frequency * ratio, time, length).connect(bend).connect(body.frequency);
	}
	body.connect(envelope(context, time, level, 0.006, length)).connect(lowpass(context, 2600)).connect(out);
};

/** A thumb piano: a round note with a small knock of wood. */
const kalimba: Voice = (context, out, time, frequency, level, length) => {
	const filter = lowpass(context, 3000);
	filter.connect(out);
	const note = tone(context, 'sine', frequency, time, length);
	note.frequency.setValueAtTime(frequency * 1.012, time);
	note.frequency.exponentialRampToValueAtTime(frequency, time + 0.04);
	note.connect(envelope(context, time, level, 0.005, length * 0.8)).connect(filter);
	tone(context, 'sine', frequency * 5.2, time, 0.1).connect(envelope(context, time, level * 0.08, 0.004, 0.1)).connect(filter);
	tone(context, 'triangle', frequency / 2, time, 0.25).connect(envelope(context, time, level * 0.14, 0.008, 0.25)).connect(filter);
};

/** A small marimba: dry wood, gone fast. */
const wood: Voice = (context, out, time, frequency, level, length) => {
	const filter = lowpass(context, 2200);
	filter.connect(out);
	const short = Math.min(length, 0.45);
	tone(context, 'sine', frequency, time, short).connect(envelope(context, time, level * 1.1, 0.004, short)).connect(filter);
	tone(context, 'sine', frequency * 3.9, time, 0.08).connect(envelope(context, time, level * 0.22, 0.003, 0.08)).connect(filter);
};

export const INSTRUMENTS = { keys, kalimba, wood };
export type Instrument = keyof typeof INSTRUMENTS;
