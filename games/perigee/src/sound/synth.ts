/** The instruments. All sound is made here, with no sound files. */
import { onLife, resumeContext, restWhenQuiet, suspendContext } from '@arcade/app-life';

const ECHO_SECONDS = 2.2;
/** The color filter takes most of the loudness out of the air. This puts it back. */
const AIR_BOOST = 3;

export type Bus = 'music' | 'effects';

interface NoteOptions {
	level: number;
	seconds?: number;
	when?: number;
	bus?: Bus;
	/** How bright the start of an electric piano note is. */
	bite?: number;
}

export const pitch = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class Synth {
	readonly context = new AudioContext({ latencyHint: 'interactive' });
	private readonly buses: Record<Bus, GainNode>;
	private readonly quiet = restWhenQuiet(this.context, { afterMs: 6000 });
	private readonly hiss = this.makeHiss();

	constructor() {
		const { context } = this;
		const limiter = new DynamicsCompressorNode(context, { threshold: -14, ratio: 4, attack: 0.004, release: 0.2 });
		const echo = new ConvolverNode(context, { buffer: this.makeEcho() });
		limiter.connect(context.destination);
		echo.connect(new GainNode(context, { gain: 0.45 })).connect(limiter);
		const makeBus = () => {
			const bus = new GainNode(context, { gain: 0 });
			bus.connect(limiter);
			bus.connect(echo);
			return bus;
		};
		this.buses = { music: makeBus(), effects: makeBus() };
		onLife((isAsleep) => (isAsleep ? suspendContext(context) : resumeContext(context)));
	}

	get now() {
		return this.context.currentTime;
	}

	setLevel(bus: Bus, level: number) {
		// Ears hear loudness on a curve, so a slider at half should not sound almost full.
		this.buses[bus].gain.setTargetAtTime(level ** 1.6, this.now, 0.05);
	}

	/** A calm electric piano: one tone that shakes another. */
	piano(midi: number, { level, seconds = 0.8, when = 0, bus = 'effects', bite = 0.8 }: NoteOptions) {
		const start = this.startAt(when, seconds);
		const frequency = pitch(midi);
		const tone = new OscillatorNode(this.context, { frequency });
		const shimmer = new OscillatorNode(this.context, { frequency: frequency * 2 });
		const depth = new GainNode(this.context, { gain: frequency * bite });
		depth.gain.setTargetAtTime(frequency * 0.06, start, 0.09);
		shimmer.connect(depth).connect(tone.frequency);
		tone.connect(this.envelope(start, level, 0.008, seconds / 4)).connect(this.buses[bus]);
		this.playFor(start, seconds + 0.6, tone, shimmer);
	}

	/** A slow, wide chord. */
	pad(midis: readonly number[], { level, seconds = 4, when = 0 }: NoteOptions) {
		const start = this.startAt(when, seconds);
		const soft = new BiquadFilterNode(this.context, { type: 'lowpass', frequency: 420, Q: 0.4 });
		const envelope = new GainNode(this.context, { gain: 0 });
		soft.frequency.setTargetAtTime(900, start, seconds * 0.4);
		envelope.gain.setValueAtTime(0, start);
		envelope.gain.linearRampToValueAtTime(level, start + seconds * 0.3);
		envelope.gain.setValueAtTime(level, start + seconds * 0.75);
		envelope.gain.linearRampToValueAtTime(0, start + seconds * 1.2);
		soft.connect(envelope).connect(this.buses.music);
		const voices = midis.flatMap((midi) => [-5, 5].map((detune) => new OscillatorNode(this.context, { type: 'triangle', frequency: pitch(midi), detune })));
		for (const voice of voices) voice.connect(soft);
		this.playFor(start, seconds * 1.25, ...voices);
	}

	bass(midi: number, { level, seconds = 0.35, when = 0 }: NoteOptions) {
		const start = this.startAt(when, seconds);
		const tone = new OscillatorNode(this.context, { type: 'triangle', frequency: pitch(midi) });
		const soft = new BiquadFilterNode(this.context, { type: 'lowpass', frequency: 340 });
		tone.connect(soft).connect(this.envelope(start, level, 0.012, seconds / 3)).connect(this.buses.music);
		this.playFor(start, seconds + 0.4, tone);
	}

	/** A soft drum. A higher `from` sounds harder. */
	drum(from: number, { level, seconds = 0.3, when = 0, bus = 'effects' }: NoteOptions) {
		const start = this.startAt(when, seconds);
		const tone = new OscillatorNode(this.context, { frequency: from });
		tone.frequency.setValueAtTime(from, start);
		tone.frequency.exponentialRampToValueAtTime(Math.max(36, from * 0.3), start + seconds * 0.7);
		tone.connect(this.envelope(start, level, 0.004, seconds / 3)).connect(this.buses[bus]);
		this.playFor(start, seconds + 0.3, tone);
	}

	/** Moving air. The color of the sound glides between two tones. */
	air(from: number, to: number, { level, seconds = 0.3, when = 0, bus = 'effects' }: NoteOptions) {
		const start = this.startAt(when, seconds);
		const wind = new AudioBufferSourceNode(this.context, { buffer: this.hiss, loop: true });
		const color = new BiquadFilterNode(this.context, { type: 'bandpass', frequency: from, Q: 0.9 });
		color.frequency.setValueAtTime(from, start);
		color.frequency.exponentialRampToValueAtTime(to, start + seconds);
		wind.connect(color).connect(this.envelope(start, level * AIR_BOOST, seconds * 0.2, seconds / 4)).connect(this.buses[bus]);
		this.playFor(start, seconds + 0.3, wind);
	}

	private startAt(when: number, seconds: number) {
		const start = Math.max(when, this.now + 0.005);
		this.quiet.heard(start - this.now + seconds);
		return start;
	}

	private envelope(start: number, level: number, attack: number, fade: number) {
		const envelope = new GainNode(this.context, { gain: 0 });
		envelope.gain.setValueAtTime(0, start);
		envelope.gain.linearRampToValueAtTime(level, start + attack);
		envelope.gain.setTargetAtTime(0, start + attack, fade);
		return envelope;
	}

	private playFor(start: number, seconds: number, ...sources: AudioScheduledSourceNode[]) {
		for (const source of sources) {
			source.start(start);
			source.stop(start + seconds);
		}
	}

	private makeEcho() {
		const { sampleRate } = this.context;
		const size = Math.floor(sampleRate * ECHO_SECONDS);
		const buffer = this.context.createBuffer(2, size, sampleRate);
		for (let channel = 0; channel < 2; channel++) {
			const samples = buffer.getChannelData(channel);
			for (let index = 0; index < size; index++) samples[index] = (Math.random() * 2 - 1) * (1 - index / size) ** 3 * 0.25;
		}
		return buffer;
	}

	private makeHiss() {
		const { sampleRate } = this.context;
		const buffer = this.context.createBuffer(1, sampleRate, sampleRate);
		const samples = buffer.getChannelData(0);
		for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
		return buffer;
	}
}
