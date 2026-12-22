/**
 * All sound, made with Web Audio nodes. Nothing is downloaded.
 *
 * Every note plays on the instrument, and in the mood, of the sound set in use (src/feel).
 * With "real stones", only the moon and the moonstone play notes: all the rest is stone on stone
 * (stone-synth.ts), and the music is the air of the place.
 *
 * The effects are written as steps of the mood's scale, not as fixed notes, so they always
 * fit the music.
 *
 * Mixing rules, to keep it calm over a long game: soft attacks, a low-pass on every
 * note, quiet levels, and the busiest effects (a swap, a tap) are the quietest.
 */

import { isAsleep, onLife, restWhenQuiet, resumeContext, suspendContext } from '@arcade/app-life';
import { feel } from '../feel/feel.svelte.ts';
import type { Instrument } from '../feel/instruments.ts';
import { INSTRUMENTS } from '../feel/instruments.ts';
import { StonePlayer } from '../feel/stone-player.ts';
import { TempleAir } from '../feel/temple-air.ts';
import type { Mood } from '../feel/sound-styles.ts';
import { CHAIN_STYLES, MATCH_STYLES, MOODS, ROOMS, TOUCH_STYLES } from '../feel/sound-styles.ts';
import { SIZE } from '../core/tuning.ts';
import type { Touch } from '../feel/touch-sounds.ts';
import { playTaps } from '../feel/touch-sounds.ts';

/** One broken stone, or one that lands: when, in seconds from now, and in which column. */
export interface StoneHit {
	at: number;
	column: number;
}

type Song = 'made' | 'comet' | 'supernova' | 'moonstone' | 'moon' | 'shuffle' | 'end' | 'coin';
export type Sfx = Song | Touch | 'page';

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** The music. The chords come from the mood. */
const MUSIC = {
	bpm: 56,
	/** Each chord lasts this many bars. */
	barsPerChord: 2,
	/** The chance of a soft high note over a chord, and of a quiet bar with only the bass. */
	topNote: 0.5,
	rest: 0.12,
	level: 1,
};

/** One note: [step of the scale (5 steps are an octave), start (s), velocity, length (s)]. */
type Note = [step: number, at: number, velocity: number, length: number];

const SONGS: Record<Song, Note[]> = {
	made: [
		[5, 0, 0.045, 1.2],
		[8, 0.08, 0.045, 1.5],
	],
	comet: [
		[-5, 0, 0.07, 1.2],
		[3, 0.02, 0.04, 0.8],
		[5, 0.07, 0.04, 0.8],
		[6, 0.12, 0.04, 0.9],
		[8, 0.17, 0.04, 1.1],
	],
	supernova: [
		[-10, 0, 0.13, 1.8],
		[-7, 0.01, 0.08, 1.6],
		[0, 0.05, 0.05, 1.4],
		[2, 0.05, 0.05, 1.4],
	],
	moonstone: [
		[-5, 0, 0.07, 2.4],
		[4, 0.05, 0.04, 1.4],
		[5, 0.14, 0.04, 1.4],
		[7, 0.23, 0.04, 1.5],
		[9, 0.32, 0.04, 1.8],
		[10, 0.41, 0.035, 2],
	],
	moon: [
		[-5, 0, 0.08, 3],
		[0, 0.05, 0.05, 2.6],
		[2, 0.15, 0.05, 2.6],
		[3, 0.25, 0.05, 2.6],
		[5, 0.4, 0.05, 2.6],
		[8, 0.7, 0.045, 2.6],
	],
	shuffle: [
		[3, 0, 0.04, 0.8],
		[2, 0.1, 0.04, 0.8],
		[0, 0.2, 0.04, 0.8],
		[2, 0.3, 0.04, 0.8],
		[3, 0.4, 0.04, 1.2],
	],
	end: [
		[-10, 0, 0.08, 3.5],
		[-2, 0.05, 0.05, 3.2],
		[0, 0.15, 0.05, 3.2],
		[2, 0.25, 0.05, 3.2],
		[3, 0.35, 0.05, 3.2],
		[5, 0.8, 0.055, 2.4],
		[7, 1.1, 0.055, 2.8],
	],
	coin: [
		[8, 0, 0.04, 0.8],
		[10, 0.07, 0.04, 1],
	],
};

/** The two things that sing in a temple of stone. Slow, so each note can ring. */
const TEMPLE_SONGS: Record<'moonstone' | 'moon' | 'end', Note[]> = {
	moonstone: [
		[0, 0, 0.09, 2.2],
		[3, 0.3, 0.075, 2.4],
		[5, 0.75, 0.06, 2.6],
	],
	moon: [
		[-5, 0, 0.13, 3],
		[0, 0.5, 0.09, 3],
		[2, 1.1, 0.07, 3],
	],
	end: [
		[-5, 0, 0.13, 3.2],
		[-3, 1.1, 0.09, 3.4],
	],
};

/** A far-off chime in the temple air: how long between two, in seconds, and the steps it can play. */
const CHIME = { soonest: 13, latest: 32, steps: [0, 2, 3, 5, 7], velocity: 0.03, length: 3 };

/** You are in the next room. */
const ARRIVE_SONG: Note[] = [
	[-5, 0, 0.1, 3],
	[0, 0.12, 0.08, 2.8],
	[3, 0.34, 0.07, 2.8],
	[5, 0.62, 0.06, 3],
];
const BELL_VELOCITY = 0.05;
/** The wind of a flight: how loud, and how its pitch goes up and comes down, in Hz. */
const FLIGHT_WIND = { level: 0.22, low: 160, high: 1500, end: 380, seconds: 3.1 };

/** A big clear breaks many stones. More hits than this only make noise. */
const MOST_CRACKS = 7;
const MOST_LANDINGS = 12;
/** Each wave of a chain breaks bigger stones: deeper by this share, down to a limit. */
const DEEPER = { each: 0.07, lowest: 0.62 };
/** From this wave on, a chain also shakes the walls. */
const WALLS_FROM_WAVE = 3;

/** Takes at most `most` from a list, spread evenly over it. */
const spread = <Item>(items: Item[], most: number) => (items.length <= most ? items : Array.from({ length: most }, (_, index) => items[Math.floor((index * items.length) / most)]));
/** Where a column is: -1 is the left edge of the board, 1 the right. */
const sideOf = (column: number) => (column / (SIZE - 1)) * 2 - 1;

/** The small sounds, for the sets that play them as notes. */
const TOUCH_NOTES: Record<Touch, Note[]> = {
	swap: [[0, 0, 0.028, 0.35]],
	blocked: [
		[-4, 0, 0.05, 0.35],
		[-5, 0.08, 0.045, 0.4],
	],
	land: [[-5, 0, 0.035, 0.3]],
	ui: [[8, 0, 0.022, 0.3]],
};

const MATCH_LEVEL = 0.095;
/** The most notes a long chain can add, the highest step it can reach, and the loudest it can get. */
const MATCH_LIMITS = { notesAdded: 5, step: 13, louder: 1.8 };
/** Instruments may ring longer than the written note. The sound engine stays awake for them. */
const LONGEST_RING = 2.4;

/** The MIDI note of a step in a mood. Steps below 0 go down from the root. */
function noteOf(mood: Mood, step: number): number {
	const count = mood.scale.length;
	const octave = Math.floor(step / count);
	return mood.root + mood.scale[step - octave * count] + octave * 12;
}

const delayUntil = (context: AudioContext, time: number) => Math.max(0, time - context.currentTime);

class Engine {
	ctx: AudioContext | null = null;
	private sfxGain!: GainNode;
	private musicGain!: GainNode;
	/** Where the notes go in: the tremolo and the room come after. */
	private sfxIn!: GainNode;
	private musicIn!: GainNode;
	/** How much of the room is heard. The sound set picks it. */
	private echo!: GainNode;
	haptics = true;
	sfxLevel = 0.8;
	musicLevel = 0.35;
	private musicOn = false;
	private timer = 0;
	private nextBar = 0;
	private bar = 0;
	/** Lets the sound engine rest after a quiet spell. Made with the context. */
	private stones: StonePlayer | null = null;
	private air: TempleAir | null = null;
	private nextChime = 0;
	private moonlight = 0;
	/** Each room of the temple has its own pitch, in semitones from the first room. */
	private roomShift = 0;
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
			wet.gain.value = ROOMS[feel.sound.room].echo;
			this.echo = wet;
			room.connect(wet).connect(tone);

			// A slow tremolo, shared by every note, gives them a gentle sway.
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
			this.stones = new StonePlayer(ctx, this.sfxGain);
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

	/** Plays one note on the instrument in use. */
	private note(midi: number, time: number, velocity: number, length: number, out: AudioNode) {
		const context = this.ctx!;
		const instrument: Instrument = INSTRUMENTS[feel.sound.instrument];
		this.quiet?.heard(delayUntil(context, time) + length * LONGEST_RING);
		// A hair off pitch each time, so it sounds played.
		const pitch = hz(midi + instrument.shift) * (1 + (Math.random() - 0.5) * 0.002);
		instrument.note(context, out, time, pitch, velocity * instrument.level, length);
	}

	/** Call when the sound set changes. */
	followSet() {
		if (!this.ctx) return;
		this.echo.gain.setTargetAtTime(ROOMS[feel.sound.room].echo, this.ctx.currentTime, 0.1);
		if (this.timer) this.followMusic();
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

	play(name: Sfx, { delay = 0 }: { delay?: number } = {}) {
		if (!this.ctx || this.sfxLevel <= 0) return;
		const time = this.ctx.currentTime + 0.01 + delay;
		if (feel.sound.hits === 'stones') return this.playStones(name, time);
		if (name === 'page') return this.breath(time);
		if (name === 'swap' || name === 'blocked' || name === 'land' || name === 'ui') return this.touch(name, time);
		this.playNotes(SONGS[name], time);
	}

	/** The same moments, played with stones. */
	private playStones(name: Sfx, time: number) {
		const stones = this.stones!;
		this.quiet?.heard(delayUntil(this.ctx!, time) + 2);
		// A full moon is felt in the walls too.
		if (name === 'moon') stones.play('boom', time, { level: 0.6, size: 0.7 });
		if (name === 'moonstone' || name === 'moon' || name === 'end') this.playNotes(TEMPLE_SONGS[name], time);
		else if (name === 'ui') stones.play('click', time);
		else if (name === 'swap' || name === 'blocked' || name === 'land') stones.play(name, time);
		else if (name === 'made' || name === 'coin') stones.play('chink', time);
		else if (name === 'comet') stones.play('rumble', time);
		else if (name === 'supernova') stones.play('boom', time);
		else stones.play('grind', time);
	}

	/** Stones break. `chain` is the wave of the swap: later waves break bigger stones. */
	clear(chain: number, broken: StoneHit[]) {
		if (feel.sound.hits === 'notes') return this.match(chain);
		if (!this.ctx || this.sfxLevel <= 0) return;
		const now = this.ctx.currentTime + 0.01;
		const size = Math.max(DEEPER.lowest, 1 - DEEPER.each * (chain - 1));
		const cracks = spread(broken, MOST_CRACKS);
		// Many cracks together are each a bit softer. Three at once are never exactly at once.
		const level = 1.5 / Math.sqrt(cracks.length || 1);
		for (const { at, column } of cracks) this.stones!.play('crack', now + at + Math.random() * 0.03, { level, size, side: sideOf(column) });
		const [first] = broken;
		if (first) this.stones!.play('rubble', now + first.at + 0.06, { level: Math.min(1.8, 0.8 + chain * 0.2), size, side: sideOf(first.column) });
		if (chain >= WALLS_FROM_WAVE) this.stones!.play('boom', now + (first?.at ?? 0), { level: Math.min(0.8, 0.2 * (chain - 1)), size });
		this.quiet?.heard(3);
	}

	/** The temple air follows the moon: 0 is empty, 1 is full. */
	setMoonlight(light: number) {
		this.moonlight = light;
		this.air?.setLight(light);
	}

	/** Rings while the moon fills, each time a step higher. */
	ringBell(index: number) {
		if (!this.ctx || this.sfxLevel <= 0 || feel.sound.music !== 'air') return;
		this.playNotes([[index - 2, 0, BELL_VELOCITY, 2.4]], this.ctx.currentTime + 0.25);
	}

	setRoomShift(semitones: number) {
		this.roomShift = semitones;
		this.air?.setShift(semitones);
	}

	/** A door of stone opens, and the wind takes you. `inside` is when you are in the tunnel, in seconds from now. */
	fly(inside: number) {
		if (!this.ctx || this.sfxLevel <= 0) return;
		const context = this.ctx;
		const time = context.currentTime + 0.01;
		const { level, low, high, end, seconds } = FLIGHT_WIND;
		this.quiet?.heard(seconds + 3);
		this.stones!.play('grind', time + inside - 0.6, { level: 1.3, size: 0.7 });
		this.stones!.play('boom', time + inside - 0.1, { level: 1, size: 0.7 });
		this.stones!.play('rumble', time + inside, { level: 0.9, size: 0.7 });

		const wind = context.createBufferSource();
		const samples = Float32Array.from({ length: context.sampleRate * 2 }, () => Math.random() * 2 - 1);
		wind.buffer = context.createBuffer(1, samples.length, context.sampleRate);
		wind.buffer.copyToChannel(samples, 0);
		wind.loop = true;
		const filter = context.createBiquadFilter();
		filter.type = 'bandpass';
		filter.Q.value = 0.9;
		filter.frequency.setValueAtTime(low, time);
		filter.frequency.exponentialRampToValueAtTime(high, time + inside + 0.5);
		filter.frequency.exponentialRampToValueAtTime(end, time + seconds);
		const gain = context.createGain();
		gain.gain.setValueAtTime(0, time);
		gain.gain.linearRampToValueAtTime(level * 0.3, time + inside * 0.6);
		gain.gain.linearRampToValueAtTime(level, time + inside + 0.2);
		gain.gain.linearRampToValueAtTime(0, time + seconds);
		wind.connect(filter).connect(gain).connect(this.sfxIn);
		wind.start(time);
		wind.stop(time + seconds);
	}

	/** You are in the next room. */
	arrive() {
		if (this.ctx && this.sfxLevel > 0) this.playNotes(ARRIVE_SONG, this.ctx.currentTime + 0.02);
	}

	/** The air drops away before something big. */
	hush(seconds: number) {
		this.air?.hush(seconds);
	}

	/** Stones land, each at its own moment. */
	landings(hits: StoneHit[]) {
		if (!this.ctx || this.sfxLevel <= 0 || !hits.length) return;
		const latest = Math.max(...hits.map((hit) => hit.at));
		if (feel.sound.hits === 'notes') return this.play('land', { delay: latest });
		const now = this.ctx.currentTime + 0.01;
		const heard = spread(hits, MOST_LANDINGS);
		const level = 1.5 / Math.sqrt(heard.length + 1);
		for (const { at, column } of heard) this.stones!.play('land', now + at, { level: level * (0.7 + Math.random() * 0.5), side: sideOf(column) });
		this.quiet?.heard(latest + 1);
	}

	private playNotes(notes: Note[], time: number) {
		const mood = MOODS[feel.sound.mood];
		// The piano has its own chords, so only the temple follows the room.
		const shift = feel.sound.hits === 'stones' ? this.roomShift : 0;
		for (const [step, at, velocity, length] of notes) this.note(noteOf(mood, step) + shift, time + at, velocity, length, this.sfxIn);
	}

	private touch(touch: Touch, time: number) {
		const style = feel.sound.touch;
		if (style === 'notes') return this.playNotes(TOUCH_NOTES[touch], time);
		this.quiet?.heard(delayUntil(this.ctx!, time) + 0.5);
		playTaps(this.ctx!, this.sfxIn, time, touch, style === 'glass' ? 'glass' : 'stone', TOUCH_STYLES[style].level);
	}

	/** A match. The match style picks its notes, and the chain style how the next waves build on it. */
	private match(chain: number) {
		if (!this.ctx || this.sfxLevel <= 0) return;
		const time = this.ctx.currentTime + 0.01;
		const mood = MOODS[feel.sound.mood];
		const { steps, gap } = MATCH_STYLES[feel.sound.match];
		const { stepsUp, notesAdded, louder } = CHAIN_STYLES[feel.sound.chain];
		const wavesBefore = chain - 1;

		const added = Math.min(MATCH_LIMITS.notesAdded, wavesBefore * notesAdded);
		const highest = Math.max(...steps);
		const allSteps = [...steps, ...Array.from({ length: added }, (_, index) => highest + (index + 1) * 2)];
		const loudness = Math.min(MATCH_LIMITS.louder, 1 + wavesBefore * louder);
		// Many notes at once are each a bit softer.
		const velocity = (MATCH_LEVEL / Math.sqrt(steps.length + added)) * loudness;
		allSteps.forEach((step, index) => {
			const wanted = Math.min(MATCH_LIMITS.step, step + wavesBefore * stepsUp);
			// Added notes roll in one by one, even after a chord.
			const wait = index < steps.length ? index * gap : steps.length * gap + (index - steps.length + 1) * 0.07;
			this.note(noteOf(mood, wanted), time + wait, velocity, 1, this.sfxIn);
		});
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
			this.followMusic();
		}
	}

	/** Starts or stops the temple air, to fit the music in use. */
	private followMusic() {
		const wantsAir = this.musicOn && feel.sound.music === 'air';
		if (wantsAir && !this.air) {
			this.air = new TempleAir(this.ctx!, this.musicIn);
			this.air.setLight(this.moonlight);
			this.air.setShift(this.roomShift);
			this.nextChime = this.ctx!.currentTime + CHIME.soonest / 2;
		} else if (!wantsAir && this.air) {
			this.air.stop();
			this.air = null;
			// The chords were not counted while the air played.
			this.nextBar = this.ctx!.currentTime + 0.5;
		}
	}

	private startMusic() {
		if (!this.ctx || this.timer || this.musicLevel <= 0 || isAsleep()) return;
		this.nextBar = this.ctx.currentTime + 0.5;
		this.followMusic();
		this.timer = window.setInterval(() => this.schedule(), 400);
	}

	/** The hum and the wind run by themselves. Now and then something chimes, far away. */
	private scheduleAir() {
		const { currentTime } = this.ctx!;
		this.quiet?.heard(2);
		if (currentTime < this.nextChime) return;
		const step = CHIME.steps[Math.floor(Math.random() * CHIME.steps.length)];
		this.note(noteOf(MOODS[feel.sound.mood], step) + this.roomShift, currentTime + 0.05, CHIME.velocity, CHIME.length, this.musicIn);
		this.nextChime = currentTime + CHIME.soonest + Math.random() * (CHIME.latest - CHIME.soonest);
	}

	/** Plays ahead a little: each chord is a low bass note and a slow roll of the rest. */
	private schedule() {
		if (!this.ctx || this.musicLevel <= 0) return;
		if (this.air) return this.scheduleAir();
		const beat = 60 / MUSIC.bpm;
		const barLen = beat * 4;
		while (this.nextBar < this.ctx.currentTime + 1.5) {
			const t = this.nextBar;
			const first = this.bar % MUSIC.barsPerChord === 0;
			const { chords } = MOODS[feel.sound.mood];
			const chord = chords[Math.floor(this.bar / MUSIC.barsPerChord) % chords.length];
			if (first) {
				this.note(chord[0] - 12, t, 0.06, barLen * 2, this.musicIn);
				if (Math.random() > MUSIC.rest) chord.slice(1).forEach((m, i) => this.note(m, t + 0.3 + i * 0.12 + Math.random() * 0.03, 0.035, barLen * 1.8, this.musicIn));
			} else if (Math.random() < MUSIC.topNote) {
				const top = chord[2 + Math.floor(Math.random() * 3)] + 12;
				this.note(top, t + beat * (1 + Math.floor(Math.random() * 2)), 0.025, 2.5, this.musicIn);
			}
			this.bar++;
			this.nextBar += barLen;
		}
	}
}

export const audio = new Engine();
