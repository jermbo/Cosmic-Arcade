/**
 * The music of the rooms. A score is a few slow layers over one long, low tone. Each layer joins at a phase of the moon,
 * so the music grows as you play. What makes a room different must be there from phase 0. To change a room's music, change its numbers here.
 */
import type { VoiceId } from './voices.ts';

interface Layer {
	voice: VoiceId;
	/** The phase of the moon at which it joins, from 0. */
	from: number;
	level: number;
	/** How long each note lasts, in beats. */
	beats: number;
	/** Octaves up or down. */
	octave: number;
	/** The chance that a note plays. Below 1 it never repeats in quite the same way. */
	chance: number;
	/** One bar in each text, eight half beats long. A number is a step of the scale, `.` is a rest, `0+2+4` is a chord. */
	bars: string[];
}

export interface Score {
	bpm: number;
	/** Evens out how loud the rooms are. */
	volume: number;
	/** The MIDI note of step 0. */
	root: number;
	/** The notes of the room, in semitones from the root. The bells of the game use them too. */
	scale: number[];
	/** How loud the long low tone is. Keep it far below the notes, or all rooms sound the same. */
	drone: number;
	layers: Layer[];
}

export const SCORES = {
	/** Old and solemn: a slow drum, and a tune on bars of stone. */
	gate: {
		bpm: 56,
		volume: 2,
		root: 62,
		scale: [0, 2, 3, 7, 8],
		drone: 0.25,
		layers: [
			{ voice: 'drum', from: 0, level: 0.15, beats: 1, octave: 0, chance: 1, bars: ['0 . . . . . 0 .', '0 . . . . . . .', '0 . . . . . 0 .', '0 . . 0 . . . .'] },
			{ voice: 'stoneBars', from: 0, level: 0.085, beats: 2, octave: 0, chance: 0.95, bars: ['0 . 3 . 4 . 3 .', '2 . 1 . 0 . . .', '0 . 3 . 5 . 4 .', '3 . . . . . . .'] },
			{ voice: 'singingBowl', from: 0, level: 0.06, beats: 6, octave: 0, chance: 1, bars: ['0 . . . . . . .', '. . . . . . . .', '3 . . . . . . .', '. . . . . . . .'] },
			{ voice: 'choir', from: 2, level: 0.04, beats: 8, octave: -1, chance: 1, bars: ['0+3+5 . . . . . . .', '. . . . . . . .', '-1+2+4 . . . . . . .', '. . . . . . . .'] },
			{ voice: 'flute', from: 3, level: 0.045, beats: 3, octave: 0, chance: 0.9, bars: ['. . . . . . . .', '5 . . . 4 . 3 .', '. . . . . . . .', '3 . 2 . 0 . . .'] },
		],
	},
	/** Under water: a harp that never stops flowing, and glass. No drum. */
	well: {
		bpm: 72,
		volume: 2,
		root: 60,
		scale: [0, 2, 4, 7, 11],
		drone: 0,
		layers: [
			{ voice: 'harp', from: 0, level: 0.06, beats: 2, octave: 0, chance: 1, bars: ['0 2 3 5 7 5 3 2', '-1 1 3 4 6 4 3 1', '-2 0 2 4 5 4 2 0', '-1 1 3 4 6 4 3 1'] },
			{ voice: 'glassHarp', from: 0, level: 0.05, beats: 7, octave: 1, chance: 1, bars: ['2 . . . . . . .', '1 . . . . . . .', '0 . . . . . . .', '1 . . . 3 . . .'] },
			{ voice: 'celesta', from: 2, level: 0.04, beats: 3, octave: 1, chance: 0.7, bars: ['. . . . . 4 . 2', '. . . . . . . .', '. . . 3 . . 1 .', '. . . . . . . .'] },
			{ voice: 'choir', from: 3, level: 0.03, beats: 8, octave: 0, chance: 1, bars: ['0+2+4 . . . . . . .', '. . . . . . . .', '-1+1+3 . . . . . . .', '. . . . . . . .'] },
		],
	},
	/** Alive and light: a thumb piano that dances, a hand drum and a flute. */
	garden: {
		bpm: 88,
		volume: 2,
		root: 65,
		scale: [0, 2, 4, 7, 9],
		drone: 0,
		layers: [
			{ voice: 'kalimba', from: 0, level: 0.085, beats: 1.5, octave: 0, chance: 0.95, bars: ['0 . 3 2 . 3 . 4', '. 3 . 2 0 . 2 .', '1 . 4 3 . 4 . 5', '. 4 . 3 2 . . .'] },
			{ voice: 'drumEdge', from: 0, level: 0.13, beats: 1, octave: 0, chance: 0.95, bars: ['. . 0 . . 0 . .', '. . 0 . . . 0 .', '. . 0 . . 0 . .', '. . 0 . 0 . 0 .'] },
			{ voice: 'drum', from: 1, level: 0.09, beats: 1, octave: 0, chance: 1, bars: ['0 . . . . . . .', '0 . . 0 . . . .'] },
			{ voice: 'flute', from: 1, level: 0.05, beats: 3, octave: 1, chance: 0.9, bars: ['3 . . . . . 2 .', '0 . . . . . . .', '4 . . . . . 3 .', '2 . . . . . . .'] },
			{ voice: 'harp', from: 3, level: 0.045, beats: 4, octave: -1, chance: 1, bars: ['0 . 2 . 4 . . .', '. . . . . . . .', '-2 . 1 . 3 . . .', '. . . . . . . .'] },
		],
	},
	/** Wide and empty: voices in the dome, and small bells very far apart. */
	stars: {
		bpm: 44,
		volume: 1.5,
		root: 57,
		scale: [0, 2, 5, 7, 10],
		drone: 0.3,
		layers: [
			{ voice: 'choir', from: 0, level: 0.05, beats: 9, octave: 0, chance: 1, bars: ['0+3+6 . . . . . . .', '. . . . . . . .', '-1+2+5 . . . . . . .', '. . . . . . . .'] },
			{ voice: 'celesta', from: 0, level: 0.07, beats: 4, octave: 1, chance: 0.85, bars: ['. . 3 . . . 5 .', '. . . . 7 . . .', '. . 4 . . . 6 .', '. . . . 2 . . .'] },
			{ voice: 'glassHarp', from: 2, level: 0.045, beats: 7, octave: 1, chance: 1, bars: ['. . . . . . . .', '3 . . . . . . .', '. . . . . . . .', '2 . . . . . . .'] },
			{ voice: 'singingBowl', from: 3, level: 0.08, beats: 8, octave: 0, chance: 1, bars: ['0 . . . . . . .', '. . . . . . . .', '3 . . . . . . .', '. . . . . . . .'] },
		],
	},
	/** Holy and strong: big drums, a steel drum and low voices, like a march. */
	shrine: {
		bpm: 76,
		volume: 1.6,
		root: 62,
		scale: [0, 1, 4, 5, 7, 8, 10],
		drone: 0.15,
		layers: [
			{ voice: 'drum', from: 0, level: 0.2, beats: 1, octave: 0, chance: 1, bars: ['0 . . 0 . . 0 .', '0 . . 0 . 0 . .'] },
			{ voice: 'drumEdge', from: 0, level: 0.13, beats: 1, octave: 0, chance: 0.95, bars: ['. . 0 . 0 . . 0', '. . 0 . 0 . 0 0'] },
			{ voice: 'tongueDrum', from: 0, level: 0.08, beats: 2, octave: 0, chance: 1, bars: ['0 . . 1 . . 2 .', '4 . 2 . 1 . . .', '0 . . 1 . . 2 .', '1 . 0 . . . . .'] },
			{ voice: 'choir', from: 1, level: 0.045, beats: 8, octave: -1, chance: 1, bars: ['0+4+7 . . . . . . .', '. . . . . . . .', '1+5+7 . . . . . . .', '0+4+9 . . . . . . .'] },
			{ voice: 'flute', from: 2, level: 0.05, beats: 3, octave: 0, chance: 0.95, bars: ['. . . . . . . .', '7 . . 6 5 . 4 .', '. . . . . . . .', '4 . 2 . 1 . 0 .'] },
		],
	},
} satisfies Record<string, Score>;

export type ScoreId = keyof typeof SCORES;
