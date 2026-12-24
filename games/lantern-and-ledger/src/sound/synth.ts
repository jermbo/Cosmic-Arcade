/** The instruments. Every sound is made here; there are no sound files. */
import { onLife, resumeContext, restWhenQuiet, suspendContext } from '@arcade/app-life';

export type Bus = 'music' | 'effects';

interface Tone {
	level: number;
	seconds: number;
	/** Seconds from now, or an exact time for the music. */
	after?: number;
	at?: number;
	bus?: Bus;
}

const ECHO_SECONDS = 2.8;

export const pitch = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class Synth {
	readonly context = new AudioContext({ latencyHint: 'interactive' });
	private readonly buses: Record<Bus, GainNode>;
	private readonly quiet = restWhenQuiet(this.context, { afterMs: 6000 });
	private readonly hiss = this.makeHiss();

	constructor() {
		const { context } = this;
		const limiter = new DynamicsCompressorNode(context, { threshold: -14, ratio: 4, attack: 0.004, release: 0.25 });
		const echo = new ConvolverNode(context, { buffer: this.makeEcho() });
		limiter.connect(context.destination);
		echo.connect(limiter);
		const makeBus = (wet: number) => {
			const bus = new GainNode(context, { gain: 0 });
			bus.connect(limiter);
			bus.connect(new GainNode(context, { gain: wet })).connect(echo);
			return bus;
		};
		this.buses = { music: makeBus(0.75), effects: makeBus(0.4) };
		onLife((isAsleep) => (isAsleep ? suspendContext(context) : resumeContext(context)));
	}

	get now() {
		return this.context.currentTime;
	}

	/** `level` goes from 0 to 100. Ears hear loudness on a curve. */
	setLevel(bus: Bus, level: number) {
		this.buses[bus].gain.setTargetAtTime((level / 100) ** 1.6, this.now, 0.08);
	}

	/** Lets the sound engine wake up from a touch. */
	wake() {
		this.quiet.heard(0.1);
		resumeContext(this.context);
	}

	/** A calm electric piano. */
	piano(midi: number, { bus = 'music', ...tone }: Tone) {
		const start = this.startOf(tone);
		const frequency = pitch(midi);
		const voice = new OscillatorNode(this.context, { frequency });
		const shimmer = new OscillatorNode(this.context, { frequency: frequency * 2 });
		const depth = new GainNode(this.context, { gain: frequency * 0.65 });
		depth.gain.setTargetAtTime(frequency * 0.05, start, 0.1);
		shimmer.connect(depth).connect(voice.frequency);
		voice.connect(this.envelope(start, tone.level, 0.01, tone.seconds / 3.5)).connect(this.buses[bus]);
		this.playFor(start, tone.seconds + 0.8, voice, shimmer);
	}

	/** A small bell of old metal. Its overtones do not quite agree. */
	bell(midi: number, { bus = 'effects', ...tone }: Tone) {
		const start = this.startOf(tone);
		for (const [ratio, part, fade] of [[1, 1, 1], [2.76, 0.34, 0.55], [5.4, 0.14, 0.28]]) {
			const voice = new OscillatorNode(this.context, { frequency: pitch(midi) * ratio });
			voice.connect(this.envelope(start, tone.level * part, 0.003, (tone.seconds * fade) / 3)).connect(this.buses[bus]);
			this.playFor(start, tone.seconds + 0.4, voice);
		}
	}

	/** A slow chord that swells and goes. */
	pad(midis: readonly number[], { bus = 'music', ...tone }: Tone) {
		const start = this.startOf(tone);
		const { level, seconds } = tone;
		const soft = new BiquadFilterNode(this.context, { type: 'lowpass', frequency: 380, Q: 0.3 });
		soft.frequency.setTargetAtTime(760, start, seconds * 0.35);
		const swell = new GainNode(this.context, { gain: 0 });
		swell.gain.setValueAtTime(0, start);
		swell.gain.linearRampToValueAtTime(level, start + seconds * 0.4);
		swell.gain.linearRampToValueAtTime(0, start + seconds * 1.2);
		soft.connect(swell).connect(this.buses[bus]);
		const voices = midis.flatMap((midi) => [-6, 5].map((detune) => new OscillatorNode(this.context, { type: 'triangle', frequency: pitch(midi), detune })));
		for (const voice of voices) voice.connect(soft);
		this.playFor(start, seconds * 1.25, ...voices);
	}

	/** A dull knock: a foot on stone, a fist on a shield. */
	thud(from: number, { bus = 'effects', ...tone }: Tone) {
		const start = this.startOf(tone);
		const voice = new OscillatorNode(this.context, { frequency: from });
		voice.frequency.setValueAtTime(from, start);
		voice.frequency.exponentialRampToValueAtTime(Math.max(34, from * 0.35), start + tone.seconds * 0.7);
		voice.connect(this.envelope(start, tone.level, 0.004, tone.seconds / 3)).connect(this.buses[bus]);
		this.playFor(start, tone.seconds + 0.3, voice);
	}

	/** Moving air: cloth, breath, flame, stone on stone. */
	air(from: number, to: number, { bus = 'effects', focus = 0.9, ...tone }: Tone & { focus?: number }) {
		const start = this.startOf(tone);
		const wind = new AudioBufferSourceNode(this.context, { buffer: this.hiss, loop: true });
		const color = new BiquadFilterNode(this.context, { type: 'bandpass', frequency: from, Q: focus });
		color.frequency.setValueAtTime(from, start);
		color.frequency.exponentialRampToValueAtTime(to, start + tone.seconds);
		wind.connect(color).connect(this.envelope(start, tone.level * 2.6, tone.seconds * 0.22, tone.seconds / 4)).connect(this.buses[bus]);
		this.playFor(start, tone.seconds + 0.4, wind);
	}

	private startOf({ after = 0, at, seconds }: Tone) {
		const start = Math.max(at ?? 0, this.now + after + 0.005);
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

	/** The sound of a stone room: soft, long, and a little dark. */
	private makeEcho() {
		const { sampleRate } = this.context;
		const size = Math.floor(sampleRate * ECHO_SECONDS);
		const buffer = this.context.createBuffer(2, size, sampleRate);
		for (let channel = 0; channel < 2; channel++) {
			const samples = buffer.getChannelData(channel);
			let dull = 0;
			for (let index = 0; index < size; index++) {
				dull += (Math.random() * 2 - 1 - dull) * 0.32;
				samples[index] = dull * (1 - index / size) ** 3.2 * 0.5;
			}
		}
		return buffer;
	}

	private makeHiss() {
		const { sampleRate } = this.context;
		const buffer = this.context.createBuffer(1, sampleRate * 2, sampleRate);
		const samples = buffer.getChannelData(0);
		for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
		return buffer;
	}
}
