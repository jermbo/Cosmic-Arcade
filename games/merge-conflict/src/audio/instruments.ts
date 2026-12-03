import type { Engine } from './engine.ts';

// The two instruments: an electric piano and a soft wooden tick.

export interface Note {
	/** A MIDI note number. 60 is middle C. */
	pitch: number;
	/** Seconds from now. */
	delay?: number;
	/** From 0 to 1. */
	loud?: number;
	seconds?: number;
	/** The part that goes to the echo, from 0 to 1. */
	echo?: number;
	/** How bright the strike is. */
	bright?: number;
}

export function frequency(pitch: number): number {
	return 440 * 2 ** ((pitch - 69) / 12);
}

/** An electric piano note: one sine that shakes the pitch of another, and fades. */
export function piano(engine: Engine, bus: AudioNode, note: Note): void {
	const { context, room } = engine;
	const { pitch, delay = 0, loud = 0.2, seconds = 0.8, echo = 0.25, bright = 1 } = note;
	const start = context.currentTime + delay;
	const end = start + seconds;
	const hz = frequency(pitch);

	const carrier = context.createOscillator();
	carrier.frequency.value = hz;
	const shaker = context.createOscillator();
	shaker.frequency.value = hz;
	const depth = context.createGain();
	depth.gain.setValueAtTime(hz * 1.4 * bright, start);
	depth.gain.exponentialRampToValueAtTime(hz * 0.08, start + Math.min(0.4, seconds));
	shaker.connect(depth);
	depth.connect(carrier.frequency);

	const level = context.createGain();
	level.gain.setValueAtTime(0.0001, start);
	level.gain.exponentialRampToValueAtTime(loud, start + 0.012);
	level.gain.exponentialRampToValueAtTime(0.0001, end);
	const soften = context.createBiquadFilter();
	soften.type = 'lowpass';
	soften.frequency.value = 3200;

	carrier.connect(soften);
	soften.connect(level);
	level.connect(bus);
	if (echo > 0) {
		const send = context.createGain();
		send.gain.value = echo;
		level.connect(send);
		send.connect(room);
	}
	for (const oscillator of [carrier, shaker]) {
		oscillator.start(start);
		oscillator.stop(end + 0.05);
	}
}

let noise: AudioBuffer | null = null;

/** A short filtered burst, like a soft key or a tap on wood. */
export function tick(engine: Engine, hz: number, loud: number, seconds = 0.05, delay = 0): void {
	const { context, effects } = engine;
	noise ??= whiteNoise(context);
	const start = context.currentTime + delay;
	const source = context.createBufferSource();
	source.buffer = noise;
	const filter = context.createBiquadFilter();
	filter.type = 'bandpass';
	filter.frequency.value = hz;
	filter.Q.value = 1.4;
	const level = context.createGain();
	level.gain.setValueAtTime(loud, start);
	level.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
	source.connect(filter);
	filter.connect(level);
	level.connect(effects);
	source.start(start, Math.random() * 0.2, seconds + 0.02);
}

function whiteNoise(context: AudioContext): AudioBuffer {
	const buffer = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
	const samples = buffer.getChannelData(0);
	for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
	return buffer;
}
