/** The choices that shape a sound set, next to its instrument. The lab shows each list as buttons. */

/** Five notes that always sound good together, and slow chords for the music in the same key. */
export interface Mood {
	label: string;
	/** The MIDI note of step 0. */
	root: number;
	scale: number[];
	chords: number[][];
}

export const MOODS = {
	night: {
		label: 'Night',
		root: 62,
		scale: [0, 3, 5, 7, 10],
		chords: [[50, 53, 57, 60, 64], [46, 50, 53, 57, 62], [41, 48, 52, 55, 60], [45, 49, 52, 57, 61], [43, 50, 53, 57, 62], [46, 53, 57, 60, 62], [50, 53, 57, 60, 64], [45, 50, 52, 57, 62]],
	},
	warm: {
		label: 'Warm',
		root: 60,
		scale: [0, 2, 4, 7, 9],
		chords: [[48, 52, 55, 59, 64], [45, 52, 55, 60, 64], [41, 48, 52, 57, 60], [43, 50, 53, 57, 62]],
	},
	mystic: {
		label: 'Mystic',
		root: 62,
		scale: [0, 2, 3, 7, 9],
		chords: [[50, 53, 57, 59, 64], [40, 47, 52, 55, 62], [43, 50, 55, 59, 64], [50, 53, 57, 60, 64]],
	},
	dawn: {
		label: 'Dawn',
		root: 62,
		scale: [0, 2, 4, 6, 9],
		chords: [[50, 54, 57, 61, 66], [40, 50, 56, 59, 64], [47, 54, 57, 62, 66], [43, 50, 54, 59, 61]],
	},
	deep: {
		label: 'Deep',
		root: 57,
		scale: [0, 3, 5, 7, 10],
		chords: [[45, 52, 55, 59, 60], [41, 48, 52, 57, 60], [38, 50, 53, 57, 64], [40, 50, 55, 59, 62]],
	},
} satisfies Record<string, Mood>;

/** What a swap, a match and a landing sound like. With stones, only the moon and the moonstone play notes. */
export const HITS = {
	stones: { label: 'Real stones' },
	notes: { label: 'Notes' },
} satisfies Record<string, { label: string }>;

/** What plays in the background. */
export const MUSIC_STYLES = {
	air: { label: 'Temple air' },
	chords: { label: 'Slow chords' },
} satisfies Record<string, { label: string }>;

/** How a match plays: steps up from the chain's own note, and the seconds between them. */
export const MATCH_STYLES = {
	rise: { label: 'Rise', steps: [0, 2, 4], gap: 0.055 },
	strum: { label: 'Strum', steps: [0, 1, 2, 4], gap: 0.026 },
	chord: { label: 'Chord', steps: [0, 2, 4], gap: 0 },
	single: { label: 'One note', steps: [0], gap: 0 },
	tumble: { label: 'Tumble', steps: [4, 2, 0], gap: 0.06 },
	deep: { label: 'Low and high', steps: [-5, 2], gap: 0.03 },
} satisfies Record<string, { label: string; steps: number[]; gap: number }>;

/** How a chain builds: steps higher, notes added and louder, for each wave after the first. */
export const CHAIN_STYLES = {
	climb: { label: 'Climb', stepsUp: 1, notesAdded: 0, louder: 0 },
	leap: { label: 'Leap', stepsUp: 2, notesAdded: 0, louder: 0 },
	stack: { label: 'Stack', stepsUp: 0, notesAdded: 1, louder: 0 },
	swell: { label: 'Swell', stepsUp: 1, notesAdded: 0, louder: 0.18 },
} satisfies Record<string, { label: string; stepsUp: number; notesAdded: number; louder: number }>;

/** The small sounds: a swap, a "no", a button and the stones that land. */
export const TOUCH_STYLES = {
	stone: { label: 'Stone', level: 1 },
	notes: { label: 'Notes', level: 1 },
	glass: { label: 'Glass', level: 1 },
	hush: { label: 'Hush', level: 0.35 },
} satisfies Record<string, { label: string; level: number }>;

/** How much echo of the room is in every sound. */
export const ROOMS = {
	close: { label: 'Close', echo: 0.1 },
	temple: { label: 'Temple', echo: 0.17 },
	room: { label: 'Room', echo: 0.26 },
	cave: { label: 'Cave', echo: 0.46 },
} satisfies Record<string, { label: string; echo: number }>;

export type HitsId = keyof typeof HITS;
export type MusicId = keyof typeof MUSIC_STYLES;
export type MoodId = keyof typeof MOODS;
export type MatchId = keyof typeof MATCH_STYLES;
export type ChainId = keyof typeof CHAIN_STYLES;
export type TouchId = keyof typeof TOUCH_STYLES;
export type RoomId = keyof typeof ROOMS;
