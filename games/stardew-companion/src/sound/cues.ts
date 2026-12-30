// What you hear for each thing you do. Every cue is a real thing that moves (paper, wood, a bag) and a note that says what it means.
// The times match the moves in src/motion, so a page is heard when it lands.
import type { Season } from '../core/types.ts';
import type { Material } from './materials.ts';
import { playMaterial, playNote } from './player.ts';
import type { Play } from './player.ts';
import { helloOf, noteAt, songOf } from './songs.ts';

/** Seconds after the start of the move when a page, a flying item and a new season are in place. */
const PAGE_LANDS = 0.25;
const ITEM_LANDS = 0.42;

/** Where the last tap was, from left to right. The sound comes from there. */
let side = 0;
export const tappedAt = (x: number) => (side = Math.max(-0.7, Math.min(0.7, (x / window.innerWidth) * 1.4 - 0.7)));

/** `gap` is the time between the notes. The later notes lean to the right, like a hand on a keyboard. */
function playSong(notes: number[], gap: number, play: Play = {}) {
	const { at = 0, pan = side * 0.5 } = play;
	notes.forEach((note, place) => playNote(note, { ...play, at: at + place * gap, pan: pan + place * 0.05 }));
}

export const cue = {
	/** A button goes down. */
	tap() {
		playMaterial('touch', { level: 0.13, pan: side });
		playNote(7, { level: 0.035, length: 0.25, pan: side });
	},
	/** A row or a link, just before its page opens. */
	touch: () => playMaterial('touch', { level: 0.12, pan: side }),
	/** The tabs are wooden keys, from low to high. */
	tab(place: number) {
		playMaterial('wood', { level: 0.17, pan: side });
		playNote([5, 7, 8, 10, 12, 14][place], { level: 0.075, length: 0.7, pan: side });
		playMaterial('page', { level: 0.028, at: 0.02 });
	},
	toggle(isOn: boolean) {
		playMaterial('wood', { level: 0.13, pan: side });
		playSong(isOn ? [7, 10] : [8, 5], 0.055, { level: 0.06, length: 0.4 });
	},

	/** A page opens out of the row, and the thing on it lands. */
	open(material: Material = 'touch') {
		playMaterial('page', { level: 0.06, pan: side, panTo: 0 });
		playMaterial(material, { level: LEVELS[material] ?? 0.11, at: PAGE_LANDS });
		playNote(5, { level: 0.04, length: 0.6, at: PAGE_LANDS });
	},
	/** A villager says hello. */
	meet(villagerId: string) {
		const [gap, ...notes] = helloOf(villagerId);
		playMaterial('page', { level: 0.06, pan: side, panTo: 0 });
		playSong(notes, gap, { level: 0.085, length: Math.max(0.35, gap * 4), at: PAGE_LANDS - 0.06, pan: -0.05 });
	},
	back() {
		playMaterial('page', { level: 0.05, pan: 0, panTo: side });
		playMaterial('touch', { level: 0.09, at: 0.23, pan: side });
		playNote(3, { level: 0.03, length: 0.45, at: 0.23 });
	},
	/** A section unfolds, or folds up. */
	unfold(isOpen: boolean) {
		playMaterial('cloth', { level: 0.075, pan: side });
		playSong(isOpen ? [5, 8] : [7, 4], 0.07, { level: 0.05, length: 0.5 });
	},

	/** The stamp comes down, the item drops in the bag, and the song of the room goes one note further. */
	check(room: string, done: number, needed: number) {
		const song = songOf(room);
		playMaterial('stamp', { level: 0.3, pan: side });
		if (done > 1) playNote(noteAt(song, done - 1, needed), { level: 0.045, length: 0.35, at: ITEM_LANDS - 0.11, pan: -0.1 });
		playMaterial('bag', { level: 0.2, at: ITEM_LANDS, pan: -0.3 });
		playNote(noteAt(song, done, needed), { level: 0.13, length: 1.1, at: ITEM_LANDS });
	},
	uncheck() {
		playMaterial('cloth', { level: 0.09, pan: side });
		playSong([6, 4], 0.09, { level: 0.06, length: 0.5 });
	},
	/** The whole song of the room, and a chord to end it. */
	bundleDone(room: string) {
		playMaterial('stamp', { level: 0.3, pan: side });
		playMaterial('bag', { level: 0.2, at: ITEM_LANDS, pan: -0.3 });
		const song = songOf(room);
		playSong(song, 0.095, { level: 0.1, length: 0.7, at: ITEM_LANDS, pan: -0.25 });
		playChord([0, 5, 8, 10, 12], ITEM_LANDS + song.length * 0.095 + 0.03);
	},
	/** Every bundle on the farm is done. */
	farmDone() {
		const at = ITEM_LANDS + 0.1;
		playMaterial('stamp', { level: 0.3, pan: side });
		playSong([5, 7, 8, 10, 9, 10, 12, 13, 12, 13, 15], 0.12, { level: 0.11, length: 0.9, at, pan: -0.3 });
		playChord([0, 5, 8, 10, 13, 15], at + 1.38);
		playMaterial('bird', { level: 0.03, at: at + 1.9, pan: 0.5 });
		playMaterial('bird', { level: 0.02, at: at + 2.5, pan: -0.6 });
	},

	/** Each letter is a touch of the pencil. Longer words climb a little. */
	letter(length: number, isLonger: boolean) {
		playMaterial('pencil', { level: isLonger ? 0.05 : 0.035, pan: -0.2 + Math.min(length, 12) * 0.04 });
		playNote(5 + Math.min(length, 8), { level: 0.018, length: 0.2 });
	},
	/** The word is the name of a thing. */
	found: () => playSong([8, 12], 0.07, { level: 0.055, length: 0.6, at: 0.05 }),

	/** A page comes off the calendar, and the new season answers. */
	season(season: Season, isLater: boolean) {
		playMaterial(isLater ? 'tear' : 'page', { level: isLater ? 0.075 : 0.07, pan: -0.1, panTo: 0.3 });
		SEASONS[season]();
	},
	night() {
		playSong([10, 8, 7, 5], 0.15, { level: 0.075, length: 1.1, pan: 0.2 });
		playMaterial('owl', { level: 0.045, at: 0.75, pan: -0.5 });
	},
	day() {
		playSong([5, 7, 8, 12], 0.11, { level: 0.08, length: 0.9, pan: -0.1 });
		playMaterial('bird', { level: 0.028, at: 0.5, pan: 0.5 });
		playMaterial('bird', { level: 0.018, at: 0.95, pan: 0.2 });
	},

	/** A few bars to try an instrument. */
	sample() {
		playMaterial('wood', { level: 0.13, pan: side });
		playSong([5, 8, 10, 9, 7, 8], 0.14, { level: 0.11, length: 0.8, at: 0.05, pan: -0.15 });
		playChord([0, 5, 8, 10], 0.95);
	},
	/** Coins, for a Joja project or a bundle of gold. */
	pay() {
		playMaterial('stamp', { level: 0.26, pan: side });
		playMaterial('coin', { level: 0.075, at: ITEM_LANDS, pan: -0.2 });
		playSong([8, 10, 13], 0.08, { level: 0.09, length: 0.8, at: ITEM_LANDS + 0.03 });
	},
};

/** The notes roll from low to high, as a hand does it. */
function playChord(notes: number[], at: number) {
	notes.forEach((note, place) => playNote(note, { level: 0.085, length: 2.2, at: at + place * 0.028, pan: -0.3 + place * 0.14 }));
}

/** The bright ones are clear at a low level. The dull ones need more. */
const LEVELS: Partial<Record<Material, number>> = { metal: 0.05, crystal: 0.045, coin: 0.05, stone: 0.085, water: 0.12, leaf: 0.075, seeds: 0.07, wood: 0.17, round: 0.22, book: 0.24, bowl: 0.13, cloth: 0.09 };

const SEASONS: Record<Season, () => void> = {
	spring() {
		playSong([5, 8, 7, 10, 12], 0.085, { level: 0.08, length: 0.7, at: 0.16 });
		playMaterial('bird', { level: 0.022, at: 0.75, pan: 0.5 });
	},
	summer() {
		playSong([5, 7, 10], 0.13, { level: 0.09, length: 1.2, at: 0.16 });
		playMaterial('water', { level: 0.05, at: 0.68, pan: -0.4 });
	},
	fall() {
		playSong([12, 10, 8, 6, 5], 0.11, { level: 0.08, length: 0.8, at: 0.16 });
		playMaterial('leaf', { level: 0.04, at: 0.4, pan: -0.5 });
		playMaterial('leaf', { level: 0.03, at: 0.85, pan: 0.5 });
	},
	winter() {
		playMaterial('wind', { level: 0.035, at: 0.1, pan: -0.6, panTo: 0.6 });
		playSong([10, 13, 12, 15], 0.19, { level: 0.055, length: 1.4, at: 0.2 });
	},
};
