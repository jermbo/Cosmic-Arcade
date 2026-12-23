/**
 * All sound, made with Web Audio nodes. Nothing is downloaded.
 *
 * The same calm electric piano as Bobble ("Night keys"), a little brighter, in F major.
 * A join plays one note of a scale: the bigger the tile, the higher the note. Every
 * other effect uses the same piano and the same scale, so it all sits inside the music.
 *
 * Mixing rules, to keep it calm over a long game: soft attacks, a low-pass on every
 * note, quiet levels, and the busiest effect (a slide) is the quietest.
 */

import { every, onLife, restWhenQuiet, resumeContext, suspendContext } from '@arcade/app-life';

export type Sfx = keyof typeof SOUNDS;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** The notes a join can play: F major pentatonic. 4 plays the first, 8 the second, and so on. */
const JOIN_SCALE = [53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77, 79, 81, 84];

/** The music. Tune here. */
const MUSIC = {
	bpm: 60,
	/** Each chord lasts this many bars. */
	barsPerChord: 2,
	/** The chords, low to high, as MIDI notes: Fmaj9, Dm9, B♭maj9, C6sus, Am7, B♭maj7, Gm9, Csus. */
	chords: [
		[41, 48, 52, 57, 67],
		[50, 53, 57, 60, 64],
		[46, 53, 57, 60, 62],
		[48, 53, 55, 57, 62],
		[45, 52, 55, 60, 64],
		[46, 50, 53, 57, 62],
		[43, 50, 53, 57, 62],
		[48, 53, 55, 60, 62],
	],
	/** The chance of a soft high note over a chord, and of a quiet bar with only the bass. */
	topNote: 0.5,
	rest: 0.12,
};

type Note = [midi: number, at: number, velocity: number, length: number];

/** Each effect as piano notes: [midi, start (s), velocity, length (s)]. */
const SOUNDS = {
	slide: [[41, 0, 0.03, 0.22]],
	blocked: [
		[45, 0, 0.05, 0.25],
		[44, 0.07, 0.04, 0.3],
	],
	undo: [
		[62, 0, 0.045, 0.5],
		[57, 0.08, 0.045, 0.6],
	],
	freeze: [
		[88, 0, 0.022, 0.9],
		[91, 0.05, 0.02, 1.1],
		[86, 0.12, 0.018, 1.2],
	],
	crack: [
		[84, 0, 0.04, 0.35],
		[79, 0.05, 0.04, 0.4],
		[89, 0.1, 0.03, 0.6],
	],
	order: [
		[65, 0, 0.06, 0.9],
		[69, 0.07, 0.06, 0.9],
		[72, 0.14, 0.06, 1],
		[77, 0.21, 0.055, 1.4],
	],
	grow: [
		[41, 0, 0.08, 1.8],
		[53, 0.06, 0.06, 1.6],
		[57, 0.14, 0.06, 1.6],
		[60, 0.22, 0.06, 1.6],
		[65, 0.32, 0.06, 1.8],
	],
	power: [
		[72, 0, 0.05, 0.9],
		[76, 0.08, 0.05, 0.9],
		[79, 0.16, 0.045, 1.2],
	],
	wild: [
		[69, 0, 0.05, 0.7],
		[74, 0.05, 0.05, 0.7],
		[79, 0.1, 0.05, 0.7],
		[84, 0.15, 0.045, 1.2],
	],
	bubble: [
		[72, 0, 0.06, 0.16],
		[84, 0.05, 0.05, 0.3],
	],
	magnet: [
		[53, 0, 0.06, 0.6],
		[57, 0.05, 0.06, 0.6],
		[60, 0.1, 0.06, 0.8],
		[65, 0.15, 0.07, 1.2],
	],
	swap: [
		[65, 0, 0.055, 0.4],
		[74, 0.08, 0.05, 0.4],
		[69, 0.18, 0.055, 0.9],
	],
	inStep: [
		[77, 0.05, 0.04, 0.8],
		[81, 0.12, 0.04, 1],
	],
	party: [
		[41, 0, 0.08, 3.5],
		[57, 0.05, 0.05, 3.2],
		[60, 0.15, 0.05, 3.2],
		[64, 0.25, 0.05, 3.2],
		[67, 0.35, 0.05, 3.2],
		[72, 0.7, 0.055, 2.4],
		[76, 0.95, 0.055, 2.4],
		[79, 1.2, 0.05, 2.6],
		[84, 1.5, 0.05, 2.8],
	],
	over: [
		[50, 0, 0.07, 3],
		[65, 0.05, 0.05, 1.6],
		[62, 0.4, 0.05, 1.6],
		[57, 0.8, 0.05, 2.4],
	],
	ui: [[81, 0, 0.022, 0.3]],
	coin: [
		[81, 0, 0.04, 0.8],
		[86, 0.07, 0.04, 1],
	],
	buy: [
		[69, 0, 0.05, 1.2],
		[74, 0.07, 0.05, 1.2],
		[77, 0.14, 0.05, 1.3],
		[81, 0.21, 0.05, 1.6],
	],
} satisfies Record<string, Note[]>;

class Engine {
	ctx: AudioContext | null = null;
	private sfxGain!: GainNode;
	private musicGain!: GainNode;
	haptics = true;
	sfxLevel = 0.8;
	musicLevel = 0.35;
	private musicOn = false;
	/** Rests the sound engine after a quiet spell, to save the battery. */
	private quiet: ReturnType<typeof restWhenQuiet> | null = null;
	private stopTimer: (() => void) | null = null;
	private nextBar = 0;
	private bar = 0;

	constructor() {
		// Cut the sound in the background. The music timer comes from `every`, which stops by itself.
		onLife((asleep) => {
			if (asleep) suspendContext(this.ctx);
			else if (this.ctx) {
				resumeContext(this.ctx);
				this.nextBar = this.ctx.currentTime + 0.5;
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
			this.applyLevels();
			this.quiet = restWhenQuiet(ctx);
		}
		this.quiet?.heard();
		resumeContext(this.ctx);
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

	setLevels(sfx: number, music: number) {
		this.sfxLevel = sfx;
		this.musicLevel = music;
		this.applyLevels();
	}

	private applyLevels() {
		if (!this.ctx) return;
		const t = this.ctx.currentTime;
		this.sfxGain.gain.setTargetAtTime(this.sfxLevel * 1.6, t, 0.05);
		this.musicGain.gain.setTargetAtTime(this.musicLevel * 2, t, 0.3);
	}

	play(name: Sfx, opts: { delay?: number; gain?: number } = {}) {
		this.playNotes(SOUNDS[name], opts.delay ?? 0, opts.gain ?? 1);
	}

	/** One note for each join, from low to high, so a double join is a tiny tune. */
	playJoins(values: number[]) {
		const notes = [...values]
			.sort((a, b) => a - b)
			.map((value, i): Note => {
				const place = Math.min(JOIN_SCALE.length - 1, Math.max(0, Math.log2(value) - 2));
				return [JOIN_SCALE[place], i * 0.07, 0.075, 0.7 + place * 0.08];
			});
		this.playNotes(notes, 0, 1);
	}

	private playNotes(notes: readonly (readonly number[])[], delay: number, gain: number) {
		if (!this.ctx || this.sfxLevel <= 0) return;
		this.quiet?.heard(5);
		const t = this.ctx.currentTime + 0.01 + delay;
		for (const [midi, at, velocity, length] of notes) this.key(midi, t + at, velocity * gain, length, this.sfxGain);
	}

	/** Short buzz on phones that allow it. */
	buzz(ms: number | number[]) {
		if (this.haptics) navigator.vibrate?.(ms);
	}

	setMusic(on: boolean) {
		this.musicOn = on;
		if (on) this.startMusic();
		else {
			this.stopTimer?.();
			this.stopTimer = null;
		}
	}

	private startMusic() {
		if (!this.ctx || this.stopTimer) return;
		this.nextBar = this.ctx.currentTime + 0.5;
		this.stopTimer = every(400, () => this.schedule());
	}

	/** Plays ahead a little: each chord is a low bass note and a slow roll of the rest. */
	private schedule() {
		if (!this.ctx || this.musicLevel <= 0) return;
		const beat = 60 / MUSIC.bpm;
		const barLen = beat * 4;
		while (this.nextBar < this.ctx.currentTime + 1.5) {
			const t = this.nextBar;
			this.quiet?.heard(10);
			const first = this.bar % MUSIC.barsPerChord === 0;
			const chord = MUSIC.chords[Math.floor(this.bar / MUSIC.barsPerChord) % MUSIC.chords.length];
			if (first) {
				this.key(chord[0] - 12, t, 0.06, barLen * 2, this.musicGain);
				if (Math.random() > MUSIC.rest) chord.slice(1).forEach((m, i) => this.key(m, t + 0.3 + i * 0.12 + Math.random() * 0.03, 0.035, barLen * 1.8, this.musicGain));
			} else if (Math.random() < MUSIC.topNote) {
				const top = chord[2 + Math.floor(Math.random() * 3)] + 12;
				this.key(top, t + beat * (1 + Math.floor(Math.random() * 2)), 0.025, 2.5, this.musicGain);
			}
			this.bar++;
			this.nextBar += barLen;
		}
	}
}

export const audio = new Engine();
