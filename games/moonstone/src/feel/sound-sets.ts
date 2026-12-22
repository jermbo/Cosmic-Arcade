/** The first sound sets, all made of notes. A place (places.ts) brings its own sound. */
import type { InstrumentId } from './instruments.ts';
import type { ChainId, HitsId, MatchId, MoodId, MusicId, RoomId, TouchId } from './sound-styles.ts';

export interface SoundValues {
	hits: HitsId;
	music: MusicId;
	instrument: InstrumentId;
	match: MatchId;
	chain: ChainId;
	mood: MoodId;
	touch: TouchId;
	room: RoomId;
}

export interface SoundSet {
	id: string;
	name: string;
	text: string;
	values: SoundValues;
}

export const SOUND_SETS: SoundSet[] = [
	{ id: 'night-keys', name: 'Night keys', text: 'A warm electric piano in the dark. The sound so far, with stone taps.', values: { hits: 'notes', music: 'chords', instrument: 'nightKeys', match: 'rise', chain: 'climb', mood: 'night', touch: 'stone', room: 'cave' } },
	{ id: 'stone-chimes', name: 'Stone chimes', text: 'You play the stones themselves. Dry, warm and earthy.', values: { hits: 'notes', music: 'chords', instrument: 'stoneBars', match: 'strum', chain: 'climb', mood: 'warm', touch: 'stone', room: 'room' } },
	{ id: 'singing-bowls', name: 'Singing bowls', text: 'One long hum for each match. The calmest of them all.', values: { hits: 'notes', music: 'chords', instrument: 'singingBowl', match: 'single', chain: 'stack', mood: 'deep', touch: 'hush', room: 'cave' } },
	{ id: 'moon-harp', name: 'Moon harp', text: 'Quick strums with a bit of old magic.', values: { hits: 'notes', music: 'chords', instrument: 'harp', match: 'strum', chain: 'climb', mood: 'mystic', touch: 'notes', room: 'cave' } },
	{ id: 'thumb-piano', name: 'Thumb piano', text: 'A soft kalimba by the fire. Chains jump high.', values: { hits: 'notes', music: 'chords', instrument: 'kalimba', match: 'rise', chain: 'leap', mood: 'warm', touch: 'stone', room: 'room' } },
	{ id: 'glass-harp', name: 'Glass harp', text: 'Slow chords that swell as a chain grows.', values: { hits: 'notes', music: 'chords', instrument: 'glassHarp', match: 'chord', chain: 'swell', mood: 'dawn', touch: 'glass', room: 'cave' } },
	{ id: 'music-box', name: 'Music box', text: 'Small notes that tumble down. Sweet, not sugary.', values: { hits: 'notes', music: 'chords', instrument: 'celesta', match: 'tumble', chain: 'climb', mood: 'dawn', touch: 'glass', room: 'room' } },
	{ id: 'deep-cave', name: 'Deep cave', text: 'A steel drum far below, with a lot of echo.', values: { hits: 'notes', music: 'chords', instrument: 'tongueDrum', match: 'deep', chain: 'leap', mood: 'deep', touch: 'stone', room: 'cave' } },
];
