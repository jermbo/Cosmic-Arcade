/** The music of each world, as data. Numbers are midi notes and eighth-note steps. */
import type { WorldId } from '../core/types.ts';

export interface Song {
	beatsPerMinute: number;
	/** Each chord lasts two bars. The first note is the bass. */
	chords: readonly (readonly number[])[];
	/** The notes that melodies and shards use. */
	scale: readonly number[];
	/** Steps of a bar (0 to 7) on which each part plays. */
	bass: readonly number[];
	drum: readonly number[];
	hat: readonly number[];
	drumTone: number;
	/** How many half tones each zone moves the song. */
	zoneShift: readonly [number, number, number];
}

export const SONGS: Record<WorldId, Song> = {
	ring: {
		beatsPerMinute: 106,
		chords: [[38, 57, 61, 64, 66], [35, 54, 57, 61, 62], [31, 50, 57, 59, 66], [33, 52, 57, 59, 62]],
		scale: [62, 64, 66, 69, 71, 74, 76, 78, 81],
		bass: [0, 3, 6],
		drum: [0, 2, 4, 6],
		hat: [1, 3, 5, 7],
		drumTone: 105,
		zoneShift: [0, -2, 3],
	},
	temple: {
		beatsPerMinute: 98,
		chords: [[33, 52, 55, 60, 64], [29, 53, 57, 60, 64], [38, 50, 53, 57, 60], [28, 52, 55, 59, 62]],
		scale: [57, 60, 62, 64, 67, 69, 72, 74, 76],
		bass: [0, 2, 3, 6],
		drum: [0, 3, 4, 6],
		hat: [2, 5, 7],
		drumTone: 88,
		zoneShift: [0, 3, -2],
	},
};
