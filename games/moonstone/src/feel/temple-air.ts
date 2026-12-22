/** The air of the Moon temple, in place of music: a low hum in the walls, and wind that comes and goes. No tune.
 * As the moon fills, high soft voices join, one after the other. */

/** The hum: soft low tones that swell at their own slow pace. [pitch in Hz, level, seconds for one swell] */
const HUM = [
	[73.4, 0.05, 19],
	[110.2, 0.032, 27],
	[146.4, 0.02, 23],
	[220.6, 0.008, 31],
];
/** The voices of the awake temple. [pitch in Hz, level, seconds for one swell, how full the moon is when it joins] */
const VOICES = [
	[220.3, 0.02, 13, 0.1],
	[293.7, 0.016, 17, 0.3],
	[440.4, 0.012, 11, 0.5],
	[587.6, 0.008, 14, 0.7],
	[880.5, 0.004, 9, 0.88],
];
/** A voice needs this much more moon to go from silent to full. */
const JOINS_OVER = 0.15;
const WIND = { level: 0.05, pitch: 420, pitchSwing: 190, swingSeconds: 17, swellSeconds: 11 };
const NOISE_SECONDS = 7;
const FADE_IN = 3;
const FADE_OUT = 1;

/** Noise that loops with no seam: its end is mixed into its start. */
function loopedNoise(context: AudioContext): AudioBuffer {
	const length = Math.floor(context.sampleRate * NOISE_SECONDS);
	const overlap = Math.floor(context.sampleRate * 0.5);
	const raw = Float32Array.from({ length: length + overlap }, () => Math.random() * 2 - 1);
	const buffer = context.createBuffer(1, length, context.sampleRate);
	const samples = buffer.getChannelData(0);
	for (let index = 0; index < length; index++) {
		const share = Math.min(1, index / overlap);
		samples[index] = raw[index] * Math.sqrt(share) + (share < 1 ? raw[length + index] * Math.sqrt(1 - share) : 0);
	}
	return buffer;
}

export class TempleAir {
	private readonly context: AudioContext;
	private readonly out: GainNode;
	private readonly sources: AudioScheduledSourceNode[] = [];
	/** Every tone and its pitch in the first room. */
	private readonly tones: { frequency: AudioParam; pitch: number }[] = [];
	private readonly voices: { gain: AudioParam; joinsAt: number }[] = [];

	constructor(context: AudioContext, out: AudioNode) {
		this.context = context;
		this.out = context.createGain();
		this.out.gain.setValueAtTime(0, context.currentTime);
		this.out.gain.linearRampToValueAtTime(1, context.currentTime + FADE_IN);
		this.out.connect(out);
		for (const [pitch, level, swell] of HUM) this.hum(pitch, level, swell);
		for (const [pitch, level, swell, joinsAt] of VOICES) this.voice(pitch, level, swell, joinsAt);
		this.wind();
	}

	/** Follows the moon: 0 is empty, 1 is full. */
	setLight(light: number) {
		for (const { gain, joinsAt } of this.voices) gain.setTargetAtTime(Math.max(0, Math.min(1, (light - joinsAt) / JOINS_OVER)), this.context.currentTime, 0.9);
	}

	/** Glides to the pitch of another room, in semitones from the first one. */
	setShift(semitones: number) {
		for (const { frequency, pitch } of this.tones) frequency.setTargetAtTime(pitch * 2 ** (semitones / 12), this.context.currentTime, 0.5);
	}

	/** The air stops for a moment, and then comes back slowly. */
	hush(seconds: number) {
		const { currentTime } = this.context;
		this.out.gain.cancelScheduledValues(currentTime);
		this.out.gain.setTargetAtTime(0.08, currentTime, 0.03);
		this.out.gain.setTargetAtTime(1, currentTime + seconds + 0.5, 0.7);
	}

	stop() {
		const { currentTime } = this.context;
		this.out.gain.cancelScheduledValues(currentTime);
		this.out.gain.setTargetAtTime(0, currentTime, FADE_OUT / 4);
		for (const source of this.sources) source.stop(currentTime + FADE_OUT);
		setTimeout(() => this.out.disconnect(), FADE_OUT * 1000 + 200);
	}

	private start(source: AudioScheduledSourceNode) {
		source.start();
		this.sources.push(source);
	}

	/** Moves a value slowly up and down around where it is. */
	private swing(target: AudioParam, amount: number, seconds: number) {
		const wave = this.context.createOscillator();
		const depth = this.context.createGain();
		wave.frequency.value = 1 / seconds;
		depth.gain.value = amount;
		wave.connect(depth).connect(target);
		this.start(wave);
	}

	private tune({ frequency }: OscillatorNode, pitch: number) {
		frequency.value = pitch;
		this.tones.push({ frequency, pitch });
	}

	private hum(pitch: number, level: number, swellSeconds: number) {
		const tone = this.context.createOscillator();
		const gain = this.context.createGain();
		this.tune(tone, pitch);
		gain.gain.value = level * 0.6;
		this.swing(gain.gain, level * 0.4, swellSeconds);
		tone.connect(gain).connect(this.out);
		this.start(tone);
	}

	/** Two tones a hair apart, like many people who hum together. */
	private voice(pitch: number, level: number, swellSeconds: number, joinsAt: number) {
		const presence = this.context.createGain();
		presence.gain.value = 0;
		presence.connect(this.out);
		const swell = this.context.createGain();
		swell.gain.value = level * 0.65;
		this.swing(swell.gain, level * 0.35, swellSeconds);
		swell.connect(presence);
		for (const detune of [-5, 6]) {
			const tone = this.context.createOscillator();
			this.tune(tone, pitch);
			tone.detune.value = detune;
			tone.connect(swell);
			this.start(tone);
		}
		this.voices.push({ gain: presence.gain, joinsAt });
	}

	private wind() {
		const noise = this.context.createBufferSource();
		const filter = this.context.createBiquadFilter();
		const gain = this.context.createGain();
		noise.buffer = loopedNoise(this.context);
		noise.loop = true;
		filter.type = 'bandpass';
		filter.frequency.value = WIND.pitch;
		filter.Q.value = 1.1;
		gain.gain.value = WIND.level * 0.55;
		this.swing(filter.frequency, WIND.pitchSwing, WIND.swingSeconds);
		this.swing(gain.gain, WIND.level * 0.45, WIND.swellSeconds);
		noise.connect(filter).connect(gain).connect(this.out);
		this.start(noise);
	}
}
