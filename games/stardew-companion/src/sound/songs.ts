// The music: a scale for each season, a song for each room of the Community Center, and a few notes for each villager.
// A song counts in steps of the scale. Five steps are one octave, so every song fits every season.
import type { Season } from '../core/types.ts';

const SCALES: Record<Season, { lowest: number; steps: number[] }> = {
	spring: { lowest: 53, steps: [0, 2, 4, 7, 9] },
	summer: { lowest: 50, steps: [0, 2, 4, 7, 9] },
	fall: { lowest: 50, steps: [0, 3, 5, 7, 10] },
	winter: { lowest: 52, steps: [0, 2, 3, 7, 10] },
};

/** The note (as on a piano, 60 is the middle C) of a step in a season. */
export function noteOf(step: number, season: Season): number {
	const { lowest, steps } = SCALES[season];
	return lowest + steps[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5);
}

export const pitchOf = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** Each check plays the next note. The last item of a bundle ends the song. */
const ROOM_SONGS: Record<string, number[]> = {
	'crafts-room': [5, 7, 8, 7, 9, 8, 11, 10],
	pantry: [5, 6, 7, 9, 8, 9, 12, 10],
	'fish-tank': [7, 5, 8, 6, 9, 7, 11, 10],
	'boiler-room': [5, 5, 8, 8, 7, 9, 8, 10],
	'bulletin-board': [8, 7, 8, 10, 9, 7, 12, 10],
	vault: [5, 8, 10, 8, 11, 10, 13, 15],
};

export const songOf = (room: string) => ROOM_SONGS[room] ?? ROOM_SONGS['crafts-room'];

/** Where the song is when `done` of `needed` items are in. */
export function noteAt(song: number[], done: number, needed: number): number {
	const place = needed > 1 ? ((done - 1) / (needed - 1)) * (song.length - 1) : song.length - 1;
	return song[Math.max(0, Math.min(song.length - 1, Math.round(place)))];
}

/** How each villager says hello: the seconds between the notes, and the notes. */
const HELLOS: Record<string, [gap: number, ...notes: number[]]> = {
	abigail: [0.09, 8, 11, 9],
	alex: [0.08, 5, 8, 10],
	caroline: [0.13, 8, 9, 7],
	clint: [0.17, 4, 3],
	demetrius: [0.12, 4, 6, 5],
	dwarf: [0.07, 3, 2, 5, 2],
	elliott: [0.16, 5, 7, 10],
	emily: [0.1, 10, 12, 11, 14],
	evelyn: [0.18, 8, 7, 10],
	george: [0.2, 3, 1],
	gus: [0.11, 4, 5, 7],
	haley: [0.09, 11, 10, 12],
	harvey: [0.15, 5, 6, 5],
	jas: [0.12, 12, 11, 13],
	jodi: [0.12, 8, 7, 8],
	kent: [0.18, 3, 5],
	krobus: [0.24, 1, 0, 2],
	leah: [0.13, 7, 9, 8],
	leo: [0.06, 13, 15, 13, 16],
	lewis: [0.13, 4, 7, 5],
	linus: [0.19, 5, 8, 7],
	marnie: [0.11, 6, 8, 7],
	maru: [0.08, 8, 10, 9, 11],
	pam: [0.14, 5, 3, 4],
	penny: [0.16, 9, 8, 10],
	pierre: [0.1, 5, 6, 8],
	robin: [0.08, 7, 7, 10],
	sam: [0.075, 7, 9, 8, 10],
	sandy: [0.12, 10, 9, 11, 10],
	sebastian: [0.2, 4, 6, 3],
	shane: [0.21, 4, 2],
	vincent: [0.065, 12, 10, 13],
	willy: [0.15, 3, 5, 4],
	wizard: [0.15, 2, 6, 9, 13],
};

export const helloOf = (villagerId: string) => HELLOS[villagerId] ?? HELLOS.gus;
