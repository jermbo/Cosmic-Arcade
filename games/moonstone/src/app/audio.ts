/**
 * All sound, made with Web Audio nodes. Nothing is downloaded.
 *
 * "Night keys": one warm electric piano (a soft FM tine) through a slow tremolo and a
 * long room. The music is slow, dark piano chords with lots of space. Every effect is
 * played on the same piano, in the same key (D minor), so the effects sit inside
 * the music instead of on top of it.
 *
 * Mixing rules, to keep it calm over a long game: no noise bursts, soft attacks,
 * a low-pass on every note, quiet levels, and the busiest effects (a swap, a tap)
 * are the quietest.
 */

import { isAsleep, onLife, restWhenQuiet, resumeContext, suspendContext } from '@arcade/app-life';

export type Sfx = 'swap' | 'blocked' | 'made' | 'comet' | 'supernova' | 'moonstone' | 'moon' | 'shuffle' | 'end' | 'ui' | 'page' | 'coin';

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** The music. Tune here. */
const MUSIC = {
	bpm: 56,
	/** Each chord lasts this many bars. */
	barsPerChord: 2,
	/** The chords, low to high, as MIDI notes: Dm9, B♭maj7, Fmaj7, A, Gm9, B♭maj9, Dm9, Asus. */
	chords: [
		[50, 53, 57, 60, 64],
		[46, 50, 53, 57, 62],
		[41, 48, 52, 55, 60],
		[45, 49, 52, 57, 61],
		[43, 50, 53, 57, 62],
		[46, 53, 57, 60, 62],
		[50, 53, 57, 60, 64],
		[45, 50, 52, 57, 62],
	],
	/** The chance of a soft high note over a chord, and of a quiet bar with only the bass. */
	topNote: 0.5,
	rest: 0.12,
	level: 1,
};

type Note = [midi: number, at: number, velocity: number, length: number];

/** Each effect as piano notes: [midi, start (s), velocity, length (s)]. */
const SOUNDS: Record<Exclude<Sfx, 'page'>, Note[]> = {
	swap: [[62, 0, 0.028, 0.35]],
	blocked: [
		[52, 0, 0.055, 0.35],
		[51, 0.08, 0.045, 0.4],
	],
	made: [
		[74, 0, 0.045, 1.2],
		[81, 0.08, 0.045, 1.5],
	],
	comet: [
		[50, 0, 0.07, 1.2],
		[69, 0.02, 0.04, 0.8],
		[74, 0.07, 0.04, 0.8],
		[77, 0.12, 0.04, 0.9],
		[81, 0.17, 0.04, 1.1],
	],
	supernova: [
		[38, 0, 0.13, 1.8],
		[45, 0.01, 0.08, 1.6],
		[62, 0.05, 0.05, 1.4],
		[65, 0.05, 0.05, 1.4],
	],
	moonstone: [
		[50, 0, 0.07, 2.4],
		[72, 0.05, 0.04, 1.4],
		[76, 0.14, 0.04, 1.4],
		[79, 0.23, 0.04, 1.5],
		[84, 0.32, 0.04, 1.8],
		[88, 0.41, 0.035, 2],
	],
	moon: [
		[46, 0, 0.08, 3],
		[62, 0.05, 0.05, 2.6],
		[65, 0.15, 0.05, 2.6],
		[69, 0.25, 0.05, 2.6],
		[74, 0.4, 0.05, 2.6],
		[81, 0.7, 0.045, 2.6],
	],
	shuffle: [
		[69, 0, 0.04, 0.8],
		[65, 0.1, 0.04, 0.8],
		[62, 0.2, 0.04, 0.8],
		[65, 0.3, 0.04, 0.8],
		[69, 0.4, 0.04, 1.2],
	],
	end: [
		[41, 0, 0.08, 3.5],
		[57, 0.05, 0.05, 3.2],
		[60, 0.15, 0.05, 3.2],
		[64, 0.25, 0.05, 3.2],
		[67, 0.35, 0.05, 3.2],
		[72, 0.8, 0.055, 2.4],
		[76, 1.1, 0.055, 2.8],
	],
	ui: [[81, 0, 0.022, 0.3]],
	coin: [
		[81, 0, 0.04, 0.8],
		[86, 0.07, 0.04, 1],
	],
};

/** The match notes climb this scale, one step for each wave of a chain (D minor pentatonic). */
const CHAIN_SCALE = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89];

class Engine {
	ctx: AudioContext | null = null;
	private sfxGain!: GainNode;
	private musicGain!: GainNode;
	/** The tremolo and room every note goes through. */
	private sfxIn!: GainNode;
	private musicIn!: GainNode;
	haptics = true;
	sfxLevel = 0.8;
	musicLevel = 0.35;
	private musicOn = false;
	private timer = 0;
	private nextBar = 0;
	private bar = 0;
	/** Lets the sound engine rest after a quiet spell. Made with the context. */
	private quiet: ReturnType<typeof restWhenQuiet> | null = null;

	constructor() {
		// Stop the sound and the music timer when the app goes to the background.
		onLife((asleep) => {
			if (asleep) {
				clearInterval(this.timer);
				this.timer = 0;
				suspendContext(this.ctx);
			} else if (this.ctx) {
				resumeContext(this.ctx);
				// Start the quiet count again, so a woken engine still rests if nothing plays.
				this.quiet?.heard();
				if (this.musicOn) this.startMusic();
			}
		});
	}

	/** Must run inside a tap or key press (browsers only allow sound after one). */
	unlock() {
		if (!this.ctx) {
			const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
			if (!Ctx) return;
			const ctx = new Ctx();
			this.ctx = ctx;
			const comp = ctx.createDynamicsCompressor();
			comp.threshold.value = -18;
			comp.ratio.value = 3;
			const tone = this.lowpass(5200);
			tone.connect(comp).connect(ctx.destination);

			const room = ctx.createConvolver();
			room.buffer = this.impulse(4.5, 2.4);
			const wet = ctx.createGain();
			wet.gain.value = 0.42;
			room.connect(wet).connect(tone);

			// A slow tremolo, shared by every note, gives the piano its gentle sway.
			const sway = ctx.createGain();
			const lfo = ctx.createOscillator();
			lfo.frequency.value = 3.5;
			const depth = ctx.createGain();
			depth.gain.value = 0.05;
			lfo.connect(depth).connect(sway.gain);
			lfo.start();
			sway.connect(tone);
			sway.connect(room);

			this.sfxGain = ctx.createGain();
			this.musicGain = ctx.createGain();
			this.sfxGain.connect(sway);
			this.musicGain.connect(sway);
			this.sfxIn = this.sfxGain;
			this.musicIn = this.musicGain;
			this.applyLevels();
			this.quiet = restWhenQuiet(ctx);
		}
		resumeContext(this.ctx);
		// A tap often makes a sound: wake a resting engine now, so that sound is not late.
		this.quiet?.heard();
		if (this.musicOn) this.startMusic();
	}

	private lowpass(freq: number) {
		const f = this.ctx!.createBiquadFilter();
		f.type = 'lowpass';
		f.frequency.value = freq;
		f.Q.value = 0.5;
		return f;
	}

	private impulse(seconds: number, decay: number): AudioBuffer {
		const ctx = this.ctx!;
		const len = Math.floor(ctx.sampleRate * seconds);
		const buf = ctx.createBuffer(2, len, ctx.sampleRate);
		for (let ch = 0; ch < 2; ch++) {
			const d = buf.getChannelData(ch);
			for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** decay;
		}
		return buf;
	}

	/**
	 * One electric piano note: a sine tine whose brightness (FM) fades fast, a faint
	 * octave bell on top, and a low-pass to keep it warm.
	 */
	private key(midi: number, t: number, velocity: number, length: number, dest: AudioNode) {
		const ctx = this.ctx!;
		this.quiet?.heard(Math.max(0, t - ctx.currentTime) + length);
		const f = hz(midi) * (1 + (Math.random() - 0.5) * 0.002);
		const car = ctx.createOscillator();
		const mod = ctx.createOscillator();
		const modDepth = ctx.createGain();
		car.frequency.value = f;
		mod.frequency.value = f;
		modDepth.gain.setValueAtTime(f * 1.3, t);
		modDepth.gain.exponentialRampToValueAtTime(f * 0.04, t + 0.6);
		mod.connect(modDepth).connect(car.frequency);
		const env = ctx.createGain();
		env.gain.setValueAtTime(0, t);
		env.gain.linearRampToValueAtTime(velocity, t + 0.006);
		env.gain.exponentialRampToValueAtTime(0.0001, t + length);
		car.connect(env).connect(this.lowpass(2100)).connect(dest);
		const bell = ctx.createOscillator();
		bell.frequency.value = f * 2;
		const bellEnv = ctx.createGain();
		bellEnv.gain.setValueAtTime(0, t);
		bellEnv.gain.linearRampToValueAtTime(velocity * 0.1, t + 0.004);
		bellEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
		bell.connect(bellEnv).connect(dest);
		for (const o of [car, mod, bell]) {
			o.start(t);
			o.stop(t + length + 0.2);
		}
	}

	/** A breath of air for page turns: gently filtered noise with a slow swell. */
	private breath(t: number) {
		const ctx = this.ctx!;
		const len = 0.4;
		const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
		const d = buf.getChannelData(0);
		for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
		const src = ctx.createBufferSource();
		src.buffer = buf;
		const g = ctx.createGain();
		g.gain.setValueAtTime(0, t);
		g.gain.linearRampToValueAtTime(0.035, t + 0.14);
		g.gain.linearRampToValueAtTime(0, t + len);
		src.connect(this.lowpass(700)).connect(g).connect(this.sfxIn);
		src.start(t);
	}

	setLevels(sfx: number, music: number) {
		this.sfxLevel = sfx;
		this.musicLevel = music;
		this.applyLevels();
		// Silent music needs no scheduler.
		if (music <= 0) this.setMusic(false);
	}

	private applyLevels() {
		if (!this.ctx) return;
		const t = this.ctx.currentTime;
		this.sfxGain.gain.setTargetAtTime(this.sfxLevel * 1.6, t, 0.05);
		this.musicGain.gain.setTargetAtTime(this.musicLevel * 2 * MUSIC.level, t, 0.3);
	}

	play(name: Sfx, opts: { delay?: number; gain?: number } = {}) {
		if (!this.ctx || this.sfxLevel <= 0) return;
		const t = this.ctx.currentTime + 0.01 + (opts.delay ?? 0);
		if (name === 'page') return this.breath(t);
		const gain = opts.gain ?? 1;
		for (const [midi, at, v, len] of SOUNDS[name]) this.key(midi, t + at, v * gain, len, this.sfxIn);
	}

	/** A match: three quick notes that start one step higher for each wave of the chain. */
	match(chain: number) {
		if (!this.ctx || this.sfxLevel <= 0) return;
		const t = this.ctx.currentTime + 0.01;
		for (const [index, offset] of [0, 2, 4].entries()) {
			const midi = CHAIN_SCALE[Math.min(CHAIN_SCALE.length - 1, chain - 1 + offset)];
			this.key(midi, t + index * 0.055, 0.055, 1, this.sfxIn);
		}
	}

	/** Short buzz on phones that allow it. */
	buzz(ms: number | number[]) {
		if (this.haptics) navigator.vibrate?.(ms);
	}

	setMusic(on: boolean) {
		this.musicOn = on;
		if (on) this.startMusic();
		else {
			clearInterval(this.timer);
			this.timer = 0;
		}
	}

	private startMusic() {
		if (!this.ctx || this.timer || this.musicLevel <= 0 || isAsleep()) return;
		this.nextBar = this.ctx.currentTime + 0.5;
		this.timer = window.setInterval(() => this.schedule(), 400);
	}

	/** Plays ahead a little: each chord is a low bass note and a slow roll of the rest. */
	private schedule() {
		if (!this.ctx || this.musicLevel <= 0) return;
		const beat = 60 / MUSIC.bpm;
		const barLen = beat * 4;
		while (this.nextBar < this.ctx.currentTime + 1.5) {
			const t = this.nextBar;
			const first = this.bar % MUSIC.barsPerChord === 0;
			const chord = MUSIC.chords[Math.floor(this.bar / MUSIC.barsPerChord) % MUSIC.chords.length];
			if (first) {
				this.key(chord[0] - 12, t, 0.06, barLen * 2, this.musicIn);
				if (Math.random() > MUSIC.rest) chord.slice(1).forEach((m, i) => this.key(m, t + 0.3 + i * 0.12 + Math.random() * 0.03, 0.035, barLen * 1.8, this.musicIn));
			} else if (Math.random() < MUSIC.topNote) {
				const top = chord[2 + Math.floor(Math.random() * 3)] + 12;
				this.key(top, t + beat * (1 + Math.floor(Math.random() * 2)), 0.025, 2.5, this.musicIn);
			}
			this.bar++;
			this.nextBar += barLen;
		}
	}
}

export const audio = new Engine();
