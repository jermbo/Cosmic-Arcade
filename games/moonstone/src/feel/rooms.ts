/** The five rooms of the temple. The colors on the page are in rooms.css, by id. To add a room, add it here, there, and in RoomCarving.svelte. */

type Color = [red: number, green: number, blue: number];

export interface Room {
	id: 'gate' | 'well' | 'garden' | 'stars' | 'shrine';
	name: string;
	/** The stone and the light of the room, for the portal. From 0 to 1. */
	stone: Color;
	light: Color;
	/** The hum and the bells of the room, in semitones from the first room. */
	shift: number;
}

export const ROOMS: Room[] = [
	{ id: 'gate', name: 'The Gate', stone: [0.24, 0.28, 0.36], light: [0.62, 0.76, 1], shift: 0 },
	{ id: 'well', name: 'The Moon Well', stone: [0.12, 0.31, 0.34], light: [0.4, 0.95, 0.88], shift: -2 },
	{ id: 'garden', name: 'The Night Garden', stone: [0.19, 0.29, 0.18], light: [0.72, 0.95, 0.45], shift: 3 },
	{ id: 'stars', name: 'The Star Hall', stone: [0.25, 0.19, 0.42], light: [0.78, 0.6, 1], shift: 5 },
	{ id: 'shrine', name: 'The Moon Shrine', stone: [0.38, 0.29, 0.19], light: [1, 0.8, 0.44], shift: 7 },
];
