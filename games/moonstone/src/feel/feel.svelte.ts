/** The sound and the motion in use. The game reads them live; the lab changes them and keeps them in this browser. */
import { CLEARS, FALLS, LIGHTS, PACES, SHAKES, SWAPS } from './motion-styles.ts';
import type { MotionValues } from './motion-sets.ts';
import { INSTRUMENTS } from './instruments.ts';
import type { BackdropId, Place } from './places.ts';
import { BACKDROPS, PLACES } from './places.ts';
import { CHAIN_STYLES, HITS, MATCH_STYLES, MOODS, ROOMS, TOUCH_STYLES } from './sound-styles.ts';
import type { SoundValues } from './sound-sets.ts';

/** The options of each value, also used by the lab to draw its buttons. */
export const SOUND_OPTIONS = { hits: HITS, instrument: INSTRUMENTS, match: MATCH_STYLES, chain: CHAIN_STYLES, mood: MOODS, touch: TOUCH_STYLES, room: ROOMS };
export const MOTION_OPTIONS = { swap: SWAPS, clear: CLEARS, fall: FALLS, light: LIGHTS, shake: SHAKES, pace: PACES };

interface SavedFeel {
	sound: SoundValues;
	motion: MotionValues;
	backdrop: BackdropId;
	/** Ids of the sets marked as good unlocks. */
	liked: string[];
}

const KEY = 'moonstone:feel';

/** Takes each saved value only when it is still an option. */
function keepKnown<Values extends object>(saved: Partial<Values> | undefined, start: Values, options: Record<keyof Values, object>): Values {
	const kept = { ...start };
	for (const key of Object.keys(start) as (keyof Values)[]) {
		const value = saved?.[key];
		if (typeof value === 'string' && value in options[key]) kept[key] = value as Values[typeof key];
	}
	return kept;
}

function load(): SavedFeel {
	let saved: Partial<SavedFeel> = {};
	try {
		saved = (JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<SavedFeel> | null) ?? {};
	} catch {
		// Blocked or broken storage: start in the first place.
	}
	const [start] = PLACES;
	// A pick from before the places had no backdrop. Start it over in the first place.
	if (!saved.backdrop || !(saved.backdrop in BACKDROPS)) saved = { liked: saved.liked };
	return {
		sound: keepKnown(saved.sound, start.sound, SOUND_OPTIONS),
		motion: keepKnown(saved.motion, start.motion, MOTION_OPTIONS),
		backdrop: saved.backdrop ?? start.backdrop,
		liked: Array.isArray(saved.liked) ? saved.liked : [],
	};
}

export const feel = $state<SavedFeel>(load());

function save() {
	try {
		localStorage.setItem(KEY, JSON.stringify(feel));
	} catch {
		// Not kept: the pick lasts for this visit.
	}
}

export function setSound(values: Partial<SoundValues>) {
	Object.assign(feel.sound, values);
	save();
}

export function setMotion(values: Partial<MotionValues>) {
	Object.assign(feel.motion, values);
	save();
}

/** In the temple the room picks the music, whatever the sound set is. Without it, the old slow chords play. */
export const playsRoomMusic = () => feel.backdrop === 'temple';

export function setBackdrop(backdrop: BackdropId) {
	feel.backdrop = backdrop;
	save();
}

export function goToPlace({ sound, motion, backdrop }: Place) {
	Object.assign(feel.sound, sound);
	Object.assign(feel.motion, motion);
	setBackdrop(backdrop);
}

export function toggleLiked(id: string) {
	feel.liked = feel.liked.includes(id) ? feel.liked.filter((other) => other !== id) : [...feel.liked, id];
	save();
}

/** True when the values in use are exactly those of a set. */
export const isInUse = <Values extends object>(inUse: Values, values: Values) => (Object.keys(values) as (keyof Values)[]).every((key) => inUse[key] === values[key]);

export const isInPlace = (place: Place) => isInUse(feel.sound, place.sound) && isInUse(feel.motion, place.motion) && feel.backdrop === place.backdrop;

/** Slow motion, for a close look in the lab. Never saved. */
export const slowMotion = $state({ times: 1 });

/** The motion in use, as numbers. */
export function motionNumbers() {
	const { swap, clear, fall, light, shake, pace } = feel.motion;
	const times = PACES[pace].times * slowMotion.times;
	return {
		times,
		swapMs: SWAPS[swap].ms * times,
		swapLift: SWAPS[swap].lift,
		clear,
		clearMs: 240 * times,
		fallMs: 290 * times,
		fallCurve: FALLS[fall].curve,
		landsAt: FALLS[fall].landsAt,
		stackMs: FALLS[fall].stackMs * times,
		twinkles: LIGHTS[light].twinkles,
		landShake: SHAKES[shake].land,
		blastShake: SHAKES[shake].blast,
		holdMs: SHAKES[shake].holdMs * times,
	};
}
