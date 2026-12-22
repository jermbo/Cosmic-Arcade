/** Plays the score of one room. No noise in it: noise that swells sounds like the sea. */
import type { Score } from './scores.ts';
import { VOICES } from './voices.ts';

const HALF_BEATS_IN_BAR = 8;
const FADE_IN = 0.8;
const FADE_OUT = 0.8;
/** A layer fades in over about this many seconds when the moon reaches its phase. */
const LAYER_FADE = 1.6;

/** The long low tone. [semitones from the root, level, seconds for one slow swell] */
const DRONE = [
	[-24, 0.05, 23],
	[-12, 0.03, 31],
	[-5, 0.011, 37],
];

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** The MIDI note of a step in a scale. Steps below 0 go down from the root. */
export function noteOf({ root, scale }: { root: number; scale: number[] }, step: number): number {
	const octave = Math.floor(step / scale.length);
	return root + scale[step - octave * scale.length] + octave * 12;
}

export class TempleMusic {
	readonly score: Score;
	private readonly context: BaseAudioContext;
	private readonly out: GainNode;
	private readonly layers: { notes: number[][]; gain: GainNode; layer: Score['layers'][number] }[];
	private readonly drones: OscillatorNode[] = [];
	/** The half beat to play next, and when. */
	private position = 0;
	private nextAt: number;

	constructor(context: BaseAudioContext, out: AudioNode, score: Score, phase: number) {
		this.context = context;
		this.score = score;
		this.out = context.createGain();
		this.out.gain.setValueAtTime(0, context.currentTime);
		this.out.gain.linearRampToValueAtTime(score.volume, context.currentTime + FADE_IN);
		this.out.connect(out);
		this.nextAt = context.currentTime + 0.4;
		this.layers = score.layers.map((layer) => {
			const gain = context.createGain();
			gain.gain.value = layer.from <= phase ? 1 : 0;
			gain.connect(this.out);
			const cells = layer.bars.flatMap((bar) => bar.split(' '));
			return { layer, gain, notes: cells.map((cell) => (cell === '.' ? [] : cell.split('+').map(Number))) };
		});
		if (score.drone) for (const [semitones, level, swell] of DRONE) this.drone(hz(score.root + semitones), level * score.drone, swell);
	}

	setPhase(phase: number) {
		for (const { layer, gain } of this.layers) gain.gain.setTargetAtTime(layer.from <= phase ? 1 : 0, this.context.currentTime, LAYER_FADE / 3);
	}

	/** Plans every note up to this time. Call it often, a little ahead. */
	schedule(until: number) {
		// After a long sleep, go on from now and do not catch up.
		if (this.nextAt < this.context.currentTime) this.nextAt = this.context.currentTime + 0.05;
		const halfBeat = 30 / this.score.bpm;
		for (; this.nextAt < until; this.nextAt += halfBeat, this.position++) {
			for (const { layer, notes, gain } of this.layers) this.playCell(layer, notes[this.position % notes.length], gain, halfBeat * 2);
		}
	}

	private playCell(layer: Score['layers'][number], steps: number[], out: AudioNode, beat: number) {
		if (!steps.length || Math.random() > layer.chance) return;
		const voice = VOICES[layer.voice];
		// The first half beat of a bar is a bit stronger. Nothing is ever exactly on time.
		const accent = this.position % HALF_BEATS_IN_BAR ? 0.85 : 1;
		const at = this.nextAt + Math.random() * 0.025;
		for (const step of steps) voice.note(this.context, out, at, hz(noteOf(this.score, step) + layer.octave * 12 + voice.shift), layer.level * voice.level * accent, layer.beats * beat);
	}

	/** The music drops away for a moment, and then comes back slowly. */
	hush(seconds: number) {
		const { currentTime } = this.context;
		this.out.gain.cancelScheduledValues(currentTime);
		this.out.gain.setTargetAtTime(this.score.volume * 0.12, currentTime, 0.03);
		this.out.gain.setTargetAtTime(this.score.volume, currentTime + seconds + 0.4, 0.5);
	}

	stop() {
		const { currentTime } = this.context;
		this.out.gain.cancelScheduledValues(currentTime);
		this.out.gain.setTargetAtTime(0, currentTime, FADE_OUT / 4);
		for (const drone of this.drones) drone.stop(currentTime + FADE_OUT);
		setTimeout(() => this.out.disconnect(), FADE_OUT * 1000 + 200);
	}

	private drone(frequency: number, level: number, swellSeconds: number) {
		const gain = this.context.createGain();
		gain.gain.value = level * 0.8;
		const swell = this.context.createOscillator();
		const depth = this.context.createGain();
		swell.frequency.value = 1 / swellSeconds;
		depth.gain.value = level * 0.2;
		swell.connect(depth).connect(gain.gain);
		// A triangle has soft overtones, so a small phone speaker can play it too.
		const dark = this.context.createBiquadFilter();
		dark.type = 'lowpass';
		dark.frequency.value = 420;
		const tone = this.context.createOscillator();
		tone.type = 'triangle';
		tone.frequency.value = frequency;
		tone.connect(dark).connect(gain).connect(this.out);
		for (const source of [tone, swell]) {
			source.start();
			this.drones.push(source);
		}
	}
}
