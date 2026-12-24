/** Slow music that makes itself up from a few chords. There is one mood for each place. */
import { every } from '@arcade/app-life';
import type { Synth } from './synth.ts';

export type MusicMood = 'ruin' | 'fight' | 'night' | 'morning';

interface Song {
	beatSeconds: number;
	beatsInBar: number;
	/** The low note first, then the notes the melody may use. */
	chords: readonly (readonly number[])[];
	/** How likely a melody note is on each beat. */
	melody: number;
	/** Broken chords under the melody. */
	hasArpeggio: boolean;
	padLevel: number;
	hasPulse?: boolean;
	hasDrips?: boolean;
	hasRain?: boolean;
}

const SONGS: Record<MusicMood, Song> = {
	ruin: { beatSeconds: 1.05, beatsInBar: 4, chords: [[38, 62, 65, 69], [34, 62, 65, 70], [31, 58, 62, 67], [33, 60, 64, 69]], melody: 0.3, hasArpeggio: false, padLevel: 0.07, hasDrips: true },
	fight: { beatSeconds: 0.52, beatsInBar: 4, chords: [[38, 62, 65, 68], [36, 60, 63, 67]], melody: 0.24, hasArpeggio: false, padLevel: 0.075, hasPulse: true },
	night: { beatSeconds: 0.62, beatsInBar: 6, chords: [[38, 57, 60, 65, 69], [43, 58, 62, 65, 70], [36, 55, 60, 64, 67], [41, 57, 60, 64, 72]], melody: 0.34, hasArpeggio: true, padLevel: 0.035, hasRain: true },
	morning: { beatSeconds: 0.74, beatsInBar: 4, chords: [[41, 57, 60, 65, 72], [36, 55, 60, 64, 67], [38, 57, 62, 65, 69], [34, 58, 62, 65, 70]], melody: 0.4, hasArpeggio: true, padLevel: 0.035 },
};

const CHECK_MS = 220;
const PLAN_AHEAD_SECONDS = 0.7;

export class Music {
	private readonly synth: Synth;
	private stopChecking: (() => void) | undefined;
	private song: Song | undefined;
	private beat = 0;
	private nextAt = 0;

	constructor(synth: Synth) {
		this.synth = synth;
	}

	play(mood: MusicMood) {
		if (this.song !== SONGS[mood]) this.beat = 0;
		this.song = SONGS[mood];
		if (this.stopChecking) return;
		this.nextAt = this.synth.now + 0.3;
		this.stopChecking = every(CHECK_MS, () => this.planAhead());
	}

	stop() {
		this.stopChecking?.();
		this.stopChecking = undefined;
	}

	private planAhead() {
		const { now } = this.synth;
		if (this.nextAt < now) this.nextAt = now + 0.05;
		while (this.song && this.nextAt < now + PLAN_AHEAD_SECONDS) {
			this.playBeat(this.song, this.nextAt);
			this.nextAt += this.song.beatSeconds;
			this.beat += 1;
		}
	}

	private playBeat(song: Song, at: number) {
		const { synth, beat } = this;
		const { beatSeconds, beatsInBar, chords } = song;
		const place = beat % beatsInBar;
		const [root, ...notes] = chords[Math.floor(beat / beatsInBar) % chords.length];
		if (place === 0) {
			synth.piano(root, { level: 0.11, seconds: beatSeconds * beatsInBar * 0.8, at });
			synth.pad(notes.slice(0, 3).map((midi) => midi - 12), { level: song.padLevel, seconds: beatSeconds * beatsInBar, at });
			if (song.hasRain) synth.air(2600, 2100, { level: 0.011, seconds: beatSeconds * beatsInBar * 1.6, at, bus: 'music', focus: 0.35 });
		}
		if (song.hasPulse && place % 2 === 0) synth.thud(place ? 52 : 60, { level: 0.26, seconds: 0.35, at, bus: 'music' });
		if (song.hasArpeggio && place > 0) synth.piano(notes[(place - 1) % notes.length], { level: 0.036, seconds: beatSeconds * 2, at });
		if (Math.random() < song.melody) {
			const late = Math.random() < 0.3 ? beatSeconds / 2 : 0;
			synth.piano(notes[Math.floor(Math.random() * notes.length)] + 12, { level: 0.042, seconds: 2.4, at: at + late });
		}
		if (song.hasDrips && Math.random() < 0.13) synth.bell(88 + Math.random() * 8, { level: 0.012, seconds: 0.35, at: at + Math.random() * beatSeconds, bus: 'music' });
	}
}
