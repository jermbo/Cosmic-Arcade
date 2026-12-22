/** Plays the song of a world. More parts join as the run gets faster and the chaser gets closer. */
import { every } from '@arcade/app-life';
import { createRandom } from '../core/random.ts';
import type { WorldId } from '../core/types.ts';
import { type Song, SONGS } from './songs.ts';
import type { Synth } from './synth.ts';

const PLAN_AHEAD_SECONDS = 0.35;
const CHECK_MS = 90;
const STEPS_IN_BAR = 8;
const STEPS_IN_CHORD = STEPS_IN_BAR * 2;
/** How full the song must be for a part to join. */
const JOINS = { bass: 0.2, drum: 0.32, hat: 0.55, ripple: 0.78 };

export class Music {
	private readonly synth: Synth;
	private stopChecking: (() => void) | null = null;
	private world: WorldId = 'ring';
	private zone = 0;
	private step = 0;
	private nextAt = 0;
	private fullness = 0;
	private rush = 0;
	private melody: number[] = [];

	constructor(synth: Synth) {
		this.synth = synth;
	}

	start(world: WorldId) {
		if (world !== this.world || !this.stopChecking) this.step = 0;
		this.world = world;
		this.zone = 0;
		if (this.stopChecking) return;
		this.nextAt = this.synth.now + 0.15;
		this.stopChecking = every(CHECK_MS, () => this.planAhead());
	}

	stop() {
		this.stopChecking?.();
		this.stopChecking = null;
	}

	setZone(zone: number) {
		this.zone = zone;
	}

	/** `fullness` 0 is only chords and a few notes. `rush` 1 is top speed. */
	setMood(fullness: number, rush: number) {
		this.fullness = fullness;
		this.rush = rush;
	}

	private planAhead() {
		const { now } = this.synth;
		// After a rest the plan is in the past: start again from now.
		if (this.nextAt < now) this.nextAt = now + 0.05;
		while (this.nextAt < now + PLAN_AHEAD_SECONDS) {
			this.playStep(this.nextAt);
			this.nextAt += 30 / (this.song.beatsPerMinute * (1 + this.rush * 0.16));
			this.step += 1;
		}
	}

	private get song(): Song {
		return SONGS[this.world];
	}

	private playStep(when: number) {
		const { song, step, synth, fullness } = this;
		const chord = song.chords[Math.floor(step / STEPS_IN_CHORD) % song.chords.length];
		const shift = song.zoneShift[this.zone];
		const inChord = step % STEPS_IN_CHORD;
		const inBar = step % STEPS_IN_BAR;
		const joins = (part: keyof typeof JOINS) => fullness >= JOINS[part];
		if (step % (STEPS_IN_CHORD * song.chords.length) === 0) this.melody = writeMelody(song, step);
		if (inChord === 0) synth.pad(chord.slice(1).map((note) => note + shift), { level: 0.055, seconds: 4.4, when });
		const note = this.melody[inChord];
		if (note && (inChord < 8 || fullness > 0)) synth.piano(note + shift, { level: 0.085, seconds: 1.5, when, bus: 'music', bite: 0.55 });
		if (joins('bass') && song.bass.includes(inBar)) synth.bass(chord[0] + shift + (inBar === 6 ? 12 : 0), { level: 0.32, when });
		if (joins('drum') && song.drum.includes(inBar)) synth.drum(song.drumTone, { level: inBar === 0 ? 0.34 : 0.22, seconds: 0.26, when, bus: 'music' });
		if (joins('hat') && song.hat.includes(inBar)) synth.air(7200, 6400, { level: 0.05, seconds: 0.06, when, bus: 'music' });
		if (joins('ripple')) synth.piano(chord[1 + (step % (chord.length - 1))] + 12 + shift, { level: 0.04, seconds: 0.4, when, bus: 'music', bite: 0.3 });
	}
}

/** A short tune of two bars that walks up and down the scale. It repeats until all chords have passed. */
function writeMelody({ scale }: Song, seed: number): number[] {
	const random = createRandom(seed + 11);
	let place = 2 + Math.floor(random() * 4);
	return Array.from({ length: STEPS_IN_CHORD }, (_, step) => {
		const isStrong = step % 4 === 0;
		if (random() > (isStrong ? 0.75 : 0.28)) return 0;
		place = Math.max(0, Math.min(scale.length - 1, place + Math.floor(random() * 5) - 2));
		return scale[place];
	});
}
