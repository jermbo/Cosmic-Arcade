/**
 * All sound, made with Web Audio nodes. Nothing is downloaded.
 *
 * Three soft instruments: water drops (plip) for the sea, glass bells for lanterns
 * and charms, and wooden blocks (knock) for handling the toy boats. Everything is
 * on one G-major pentatonic scale, so it is always in tune. Effects are rendered
 * once with an OfflineAudioContext (filters, envelopes, a small room), then played
 * back cheaply.
 *
 * Mixing rules, to keep it soft: no raw noise bursts, no sharp attacks (4 ms or
 * more), a low-pass on every voice, and quiet levels.
 */

export type Sfx =
	| 'place'
	| 'turn'
	| 'lift'
	| 'blocked'
	| 'splash'
	| 'hit'
	| 'sink'
	| 'charm'
	| 'flare'
	| 'spy'
	| 'gull'
	| 'yours'
	| 'win'
	| 'lose'
	| 'ui'
	| 'page'
	| 'coin'
	| 'buy';

const RATE = 44100;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const G3 = 55;
const SCALE = [0, 2, 4, 7, 9]; // G A B D E
/** Scale step 0 is G3; step 5 is G4, step 10 is G5. */
const note = (step: number) => hz(G3 + SCALE[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5));

type Voice = (ctx: BaseAudioContext, out: AudioNode, t: number, freq: number, level: number, length?: number) => void;

function env(ctx: BaseAudioContext, t: number, level: number, attack: number, length: number): GainNode {
	const g = ctx.createGain();
	g.gain.setValueAtTime(0, t);
	g.gain.linearRampToValueAtTime(level, t + attack);
	g.gain.exponentialRampToValueAtTime(0.0001, t + length);
	return g;
}

function osc(ctx: BaseAudioContext, type: OscillatorType, freq: number, t: number, length: number) {
	const o = ctx.createOscillator();
	o.type = type;
	o.frequency.value = freq;
	o.start(t);
	o.stop(t + length + 0.05);
	return o;
}

function lowpass(ctx: BaseAudioContext, freq: number, q = 0.5) {
	const f = ctx.createBiquadFilter();
	f.type = 'lowpass';
	f.frequency.value = freq;
	f.Q.value = q;
	return f;
}

// ---------------------------------------------------------------- instruments

/** Soft glass bell: near-harmonic partials, the upper ones fade first. */
const bell: Voice = (ctx, out, t, f, level, length = 1.4) => {
	const lp = lowpass(ctx, 4200);
	lp.connect(out);
	for (const [ratio, amp, life] of [
		[1, 1, 1],
		[2, 0.22, 0.5],
		[3.01, 0.06, 0.28],
	] as const) {
		const o = osc(ctx, 'sine', f * ratio, t, length * life);
		o.connect(env(ctx, t, level * amp, 0.006, length * life)).connect(lp);
	}
};

/** A water drop: a round sine that slides up into its note, with a soft tail. */
const plip: Voice = (ctx, out, t, f, level, length = 0.9) => {
	const lp = lowpass(ctx, 3600);
	lp.connect(out);
	const o = osc(ctx, 'sine', f, t, length);
	o.frequency.setValueAtTime(f * 0.62, t);
	o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
	o.connect(env(ctx, t, level, 0.005, length * 0.55)).connect(lp);
	const ring = osc(ctx, 'sine', f * 2, t, length);
	ring.connect(env(ctx, t + 0.02, level * 0.18, 0.01, length)).connect(lp);
};

/** A warm wooden block: a short sine with a little pitch settle and a hollow overtone. */
const knock: Voice = (ctx, out, t, f, level, length = 0.6) => {
	const lp = lowpass(ctx, 2200);
	lp.connect(out);
	const o = osc(ctx, 'sine', f, t, length * 0.5);
	o.frequency.setValueAtTime(f * 1.06, t);
	o.frequency.exponentialRampToValueAtTime(f, t + 0.025);
	o.connect(env(ctx, t, level, 0.004, length * 0.5)).connect(lp);
	const hollow = osc(ctx, 'triangle', f * 1.5, t, 0.12);
	hollow.connect(env(ctx, t, level * 0.3, 0.004, 0.12)).connect(lp);
	const body = osc(ctx, 'sine', f / 2, t, 0.25);
	body.connect(env(ctx, t, level * 0.2, 0.008, 0.25)).connect(lp);
};

/** A soft splash: a low drop that sinks in pitch, under a gentle swell of filtered air. */
function splash(ctx: BaseAudioContext, out: AudioNode, t: number, level: number) {
	const lp = lowpass(ctx, 1400);
	lp.connect(out);
	const o = osc(ctx, 'sine', note(4), t, 0.5);
	o.frequency.setValueAtTime(note(6), t);
	o.frequency.exponentialRampToValueAtTime(note(1), t + 0.3);
	o.connect(env(ctx, t, level, 0.006, 0.4)).connect(lp);
	const len = 0.45;
	const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
	const d = buf.getChannelData(0);
	for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
	const src = ctx.createBufferSource();
	src.buffer = buf;
	const g = ctx.createGain();
	g.gain.setValueAtTime(0, t);
	g.gain.linearRampToValueAtTime(level * 0.35, t + 0.06);
	g.gain.linearRampToValueAtTime(0, t + len);
	src.connect(lowpass(ctx, 900)).connect(g).connect(out);
	src.start(t);
}

/** A warm pad for the music: stacked sines and triangles, slow in and out. */
function pad(ctx: BaseAudioContext, out: AudioNode, t: number, freqs: number[], length: number, level: number) {
	const lp = lowpass(ctx, 900, 0.3);
	const g = ctx.createGain();
	g.gain.setValueAtTime(0, t);
	g.gain.linearRampToValueAtTime(level, t + length * 0.4);
	g.gain.linearRampToValueAtTime(0, t + length);
	lp.connect(g).connect(out);
	for (const f of freqs) {
		for (const [type, detune] of [
			['sine', -5],
			['triangle', 5],
		] as const) {
			const o = osc(ctx, type, f, t, length);
			o.detune.value = detune;
			o.connect(lp);
		}
	}
}

/** A breath of air for page turns: filtered noise with a slow swell. */
function breath(ctx: BaseAudioContext, out: AudioNode, t: number, level: number) {
	const len = 0.35;
	const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
	const d = buf.getChannelData(0);
	for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
	const src = ctx.createBufferSource();
	src.buffer = buf;
	const g = ctx.createGain();
	g.gain.setValueAtTime(0, t);
	g.gain.linearRampToValueAtTime(level, t + 0.12);
	g.gain.linearRampToValueAtTime(0, t + len);
	src.connect(lowpass(ctx, 800)).connect(g).connect(out);
	src.start(t);
}

type Render = (ctx: BaseAudioContext, out: AudioNode) => void;

const run = (v: Voice, steps: number[], gap: number, level: number, len: number): Render => (c, o) => steps.forEach((s, i) => v(c, o, i * gap, note(s), level, len));

const SOUNDS: Record<Sfx, { length: number; room: number; render: Render }> = {
	place: { length: 0.6, room: 0.25, render: (c, o) => knock(c, o, 0, note(7), 0.16, 0.5) },
	turn: { length: 0.5, room: 0.25, render: run(knock, [9, 11], 0.06, 0.12, 0.4) },
	lift: { length: 0.5, room: 0.3, render: (c, o) => plip(c, o, 0, note(12), 0.08, 0.4) },
	blocked: { length: 0.5, room: 0.2, render: (c, o) => knock(c, o, 0, note(2), 0.11, 0.3) },
	splash: {
		length: 1.2,
		room: 0.45,
		render: (c, o) => {
			splash(c, o, 0, 0.14);
			plip(c, o, 0.12, note(11), 0.05, 0.7);
		},
	},
	hit: {
		length: 1.6,
		room: 0.4,
		render: (c, o) => {
			knock(c, o, 0, note(5), 0.14, 0.4);
			bell(c, o, 0.05, note(12), 0.11, 1.3);
			bell(c, o, 0.11, note(14), 0.06, 1.1);
		},
	},
	sink: {
		length: 2.6,
		room: 0.5,
		render: (c, o) => {
			bell(c, o, 0, note(10), 0.1, 1.8);
			[13, 11, 9, 8, 6, 5].forEach((s, i) => plip(c, o, 0.18 + i * 0.11, note(s), 0.06 + i * 0.006, 0.5));
		},
	},
	charm: { length: 2, room: 0.5, render: run(bell, [12, 14, 15, 17], 0.08, 0.09, 1.2) },
	flare: { length: 1.6, room: 0.45, render: run(plip, [8, 10, 12, 14, 15, 17], 0.05, 0.07, 0.6) },
	spy: { length: 1.4, room: 0.45, render: run(bell, [15, 13], 0.16, 0.08, 1) },
	gull: {
		length: 1.2,
		room: 0.4,
		render: (c, o) => {
			// Two soft calls that slide down, like a far-off gull.
			for (const t of [0, 0.22]) {
				const lp = lowpass(c, 2400);
				lp.connect(o);
				const s = osc(c, 'sine', note(17), t, 0.3);
				s.frequency.setValueAtTime(note(18), t);
				s.frequency.exponentialRampToValueAtTime(note(14), t + 0.25);
				s.connect(env(c, t, 0.06, 0.02, 0.3)).connect(lp);
			}
		},
	},
	yours: { length: 0.9, room: 0.4, render: (c, o) => plip(c, o, 0, note(13), 0.06, 0.6) },
	win: {
		length: 4.5,
		room: 0.5,
		render: (c, o) => {
			pad(c, o, 0, [note(0), note(2), note(3), note(5)], 4, 0.06);
			[5, 7, 8, 10, 12, 13, 15].forEach((s, i) => bell(c, o, 0.1 + i * 0.13, note(s), 0.11, 1.6));
		},
	},
	lose: {
		length: 3.5,
		room: 0.5,
		render: (c, o) => {
			pad(c, o, 0, [note(-2), note(1), note(3)], 3, 0.05);
			[12, 10, 9, 7].forEach((s, i) => plip(c, o, 0.1 + i * 0.2, note(s), 0.09, 1.2));
		},
	},
	ui: { length: 0.3, room: 0.3, render: (c, o) => plip(c, o, 0, note(12), 0.05, 0.2) },
	page: { length: 0.5, room: 0.3, render: (c, o) => breath(c, o, 0, 0.05) },
	coin: { length: 0.9, room: 0.4, render: run(bell, [15, 17], 0.06, 0.08, 0.55) },
	buy: { length: 1.6, room: 0.45, render: run(bell, [10, 12, 15, 17], 0.07, 0.1, 1) },
};

function impulse(ctx: BaseAudioContext, seconds: number): AudioBuffer {
	const len = Math.floor(ctx.sampleRate * seconds);
	const buf = ctx.createBuffer(2, len, ctx.sampleRate);
	for (let ch = 0; ch < 2; ch++) {
		const d = buf.getChannelData(ch);
		for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
	}
	return buf;
}

async function render(length: number, room: number, draw: Render): Promise<AudioBuffer> {
	const off = new OfflineAudioContext(2, Math.ceil(RATE * (length + 1)), RATE);
	const bus = off.createGain();
	const verb = off.createConvolver();
	verb.buffer = impulse(off, 1.8);
	const wet = off.createGain();
	wet.gain.value = room;
	const tone = lowpass(off, 6000);
	bus.connect(tone).connect(off.destination);
	bus.connect(verb).connect(wet).connect(off.destination);
	draw(off, bus);
	return off.startRendering();
}

// ---------------------------------------------------------------- music

/** Gmaj7, Em7, Cmaj7, Dsus: as MIDI notes, low and close. */
const CHORDS = [
	[43, 47, 50, 54],
	[40, 47, 50, 55],
	[48, 52, 55, 59],
	[50, 55, 57, 62],
].map((c) => c.map(hz));

/** The music's tempo and how busy the melody is (0..1). */
const BPM = 60;
const BUSY = 0.32;

class Engine {
	ctx: AudioContext | null = null;
	private sfxGain!: GainNode;
	private musicGain!: GainNode;
	private buffers = new Map<string, AudioBuffer>();
	private prepared: Promise<void> | null = null;
	haptics = true;
	sfxLevel = 0.8;
	musicLevel = 0.35;
	private musicOn = false;
	private nextBeat = 0;
	private beat = 0;
	private timer = 0;
	private lastStep = 10;

	/** Must run inside a tap or key press (browsers only allow sound after one). */
	unlock() {
		if (!this.ctx) {
			const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
			if (!Ctx) return;
			this.ctx = new Ctx();
			const comp = this.ctx.createDynamicsCompressor();
			comp.threshold.value = -20;
			comp.ratio.value = 2.5;
			comp.connect(this.ctx.destination);
			this.sfxGain = this.ctx.createGain();
			this.musicGain = this.ctx.createGain();
			this.sfxGain.connect(comp);
			this.musicGain.connect(comp);
			this.applyLevels();
			void this.prepare();
		}
		if (this.ctx.state === 'suspended') void this.ctx.resume();
		if (this.musicOn) this.startMusic();
	}

	/** Renders every sound once. */
	private prepare(): Promise<void> {
		if (this.prepared) return this.prepared;
		this.prepared = (async () => {
			for (const [name, def] of Object.entries(SOUNDS)) this.buffers.set(name, await render(def.length, def.room, def.render));
			for (let s = 8; s < 20; s++) this.buffers.set(`m${s}`, await render(2, 0.55, (c, o) => plip(c, o, 0, note(s), 0.06, 1.6)));
			for (const [i, chord] of CHORDS.entries()) this.buffers.set(`pad${i}`, await render(8, 0.5, (c, o) => pad(c, o, 0, chord, 8, 0.03)));
		})();
		return this.prepared;
	}

	setLevels(sfx: number, music: number) {
		this.sfxLevel = sfx;
		this.musicLevel = music;
		this.applyLevels();
	}

	private applyLevels() {
		if (!this.ctx) return;
		const t = this.ctx.currentTime;
		this.sfxGain.gain.setTargetAtTime(this.sfxLevel * 0.85, t, 0.05);
		this.musicGain.gain.setTargetAtTime(this.musicLevel * 0.5, t, 0.3);
	}

	play(name: Sfx, opts: { delay?: number; gain?: number } = {}) {
		if (!this.ctx || this.sfxLevel <= 0) return;
		this.playBuffer(name, this.ctx.currentTime + (opts.delay ?? 0), this.sfxGain, opts.gain ?? 1);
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
		if (!this.ctx || this.timer) return;
		this.nextBeat = this.ctx.currentTime + 0.4;
		this.timer = window.setInterval(() => this.schedule(), 150);
	}

	/** Slow, sparse water-drop melody over soft chords. Two bars per chord, in eighths. */
	private schedule() {
		if (!this.ctx || this.musicLevel <= 0) return;
		const eighth = 60 / BPM / 2;
		while (this.nextBeat < this.ctx.currentTime + 0.5) {
			const t = this.nextBeat;
			if (this.beat % 16 === 0) this.playBuffer(`pad${Math.floor(this.beat / 16) % 4}`, t, this.musicGain, 1);
			const strong = this.beat % 4 === 0;
			if (Math.random() < (strong ? 0.4 + BUSY * 0.5 : BUSY * 0.35)) {
				this.lastStep = Math.max(8, Math.min(19, this.lastStep + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
				this.playBuffer(`m${this.lastStep}`, t, this.musicGain, strong ? 1 : 0.6);
			}
			this.beat++;
			this.nextBeat += eighth;
		}
	}

	private playBuffer(name: string, t: number, dest: AudioNode, gain: number) {
		const buf = this.buffers.get(name);
		if (!buf || !this.ctx) return;
		const src = this.ctx.createBufferSource();
		src.buffer = buf;
		const g = this.ctx.createGain();
		g.gain.value = gain;
		src.connect(g).connect(dest);
		src.start(t);
	}
}

export const audio = new Engine();
