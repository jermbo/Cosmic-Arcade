// The room where the sounds play. It holds the made sounds and starts them at the right time, level and place between left and right.
import { onLife, restWhenQuiet, resumeContext, suspendContext } from '@arcade/app-life';
import type { Season } from '../core/types.ts';
import { whenStill } from '../motion/transitions.ts';
import { INSTRUMENTS, NOTE_SECONDS } from './instruments.ts';
import type { Instrument } from './instruments.ts';
import { MATERIAL_SECONDS, MATERIALS } from './materials.ts';
import type { Material } from './materials.ts';
import { noteOf, pitchOf } from './songs.ts';
import { filter, record } from './studio.ts';

/** `at` is in seconds from now. `pan` goes from -1 (left) to 1 (right), and `panTo` lets a sound move along. */
export type Play = { at?: number; level?: number; length?: number; pan?: number; panTo?: number };
export type Mood = { season: Season; isNight: boolean };

const TAKES = 3;
/** A sound that is this late (seconds) no longer fits what you see. */
const LATEST = 0.35;
const LOUDNESS = 2.1;
/** The first screen comes first (milliseconds). */
const PREPARE_AFTER = 700;
const FIRST_NOTES = Array.from({ length: 14 }, (_, at) => at + 3);

type Stage = { context: AudioContext; in: GainNode; light: BiquadFilterNode; room: GainNode; quiet: ReturnType<typeof restWhenQuiet> };

let stage: Stage | null = null;
let instrument: Instrument | null = null;
let mood: Mood = { season: 'spring', isNight: false };
let preparing = 0;
const made = new Map<string, Promise<AudioBuffer>>();
const lastTake = new Map<Material, number>();

onLife((isAsleep) => {
	if (isAsleep && stage) suspendContext(stage.context);
});

export const isSoundOn = () => instrument !== null;

/** `null` is no sound. */
export function setInstrument(next: Instrument | null) {
	if (next === instrument) return;
	for (const key of made.keys()) if (key.startsWith('note')) made.delete(key);
	instrument = next;
	prepareSoon();
}

/** The season gives the scale. At night everything is a little softer, and the room is larger. */
export function setMood(next: Mood) {
	const isNewSeason = next.season !== mood.season;
	mood = next;
	if (stage) setLight(stage);
	if (isNewSeason) prepareSoon();
}

export function playNote(step: number, { level = 0.12, length = 1, ...play }: Play = {}) {
	if (!instrument) return;
	start(noteSound(instrument, noteOf(step, mood.season)), { level: level * vary(0.08), length, ...play }, 1, 900 + level * 26_000);
}

export function playMaterial(material: Material, { level = 0.12, ...play }: Play = {}) {
	if (!instrument) return;
	// Never the same take twice in a row.
	const take = ((lastTake.get(material) ?? 0) + 1 + Math.floor(Math.random() * (TAKES - 1))) % TAKES;
	lastTake.set(material, take);
	start(materialSound(material, take), { level: level * vary(0.12), ...play }, vary(0.03));
}

const vary = (spread: number) => 1 + (Math.random() * 2 - 1) * spread;

function start(sound: Promise<AudioBuffer>, { at = 0, level = 0.1, length, pan = 0, panTo }: Play, speed: number, brightness?: number) {
	const here = openStage();
	if (!here) return;
	const { context } = here;
	const time = context.currentTime + at;
	void sound.then((buffer) => {
		if (context.currentTime - time > LATEST) return;
		const begin = Math.max(time, context.currentTime);
		const source = context.createBufferSource();
		const gain = context.createGain();
		const place = context.createStereoPanner();
		source.buffer = buffer;
		source.playbackRate.value = speed;
		gain.gain.setValueAtTime(level, begin);
		if (length !== undefined) gain.gain.setTargetAtTime(0, begin + length * 0.6, length * 0.18);
		place.pan.setValueAtTime(pan, begin);
		if (panTo !== undefined) place.pan.linearRampToValueAtTime(panTo, begin + buffer.duration);
		// A soft touch is also a darker one, as on a real piano.
		const last = brightness === undefined ? source : source.connect(filter(context, 'lowpass', brightness));
		last.connect(gain).connect(place).connect(here.in);
		source.start(begin);
		here.quiet.heard(at + buffer.duration);
	});
}

/** A browser gives no sound before the first tap. */
function openStage(): Stage | null {
	if (navigator.userActivation?.hasBeenActive === false) return null;
	stage ??= buildStage();
	// It stopped when you went back to the game, so wake it here.
	resumeContext(stage.context);
	stage.quiet.heard();
	return stage;
}

function buildStage(): Stage {
	// Music or a podcast on the phone keeps playing next to these sounds.
	const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
	if (session) session.type = 'ambient';
	const context = new AudioContext({ latencyHint: 'interactive' });
	const input = context.createGain();
	input.gain.value = LOUDNESS;
	const light = filter(context, 'lowpass', 9000);
	const echo = context.createConvolver();
	const room = context.createGain();
	const limit = context.createDynamicsCompressor();
	limit.threshold.value = -10;
	limit.ratio.value = 5;
	echo.buffer = farmhouse(context);
	input.connect(light).connect(limit).connect(context.destination);
	light.connect(room).connect(echo).connect(limit);
	const built = { context, in: input, light, room, quiet: restWhenQuiet(context) };
	setLight(built);
	return built;
}

function setLight({ context, light, room }: Stage) {
	light.frequency.setTargetAtTime(mood.isNight ? 3200 : 9000, context.currentTime, 0.2);
	room.gain.setTargetAtTime(mood.isNight ? 0.5 : 0.28, context.currentTime, 0.2);
}

/** The echo of a small wooden room: a few early walls, then a tail that gets darker as it fades. */
function farmhouse(context: BaseAudioContext): AudioBuffer {
	const length = Math.floor(context.sampleRate * 1.1);
	const room = context.createBuffer(2, length, context.sampleRate);
	for (const [channel, walls] of [[0, [0.011, 0.019, 0.031]], [1, [0.013, 0.023, 0.029]]] as [number, number[]][]) {
		const samples = room.getChannelData(channel);
		let dark = 0;
		for (let at = 0; at < length; at++) {
			const time = at / length;
			const open = 0.5 * (1 - time) ** 2 + 0.03;
			dark += open * (Math.random() * 2 - 1 - dark);
			samples[at] = dark * Math.exp(-6.5 * time) * Math.min(1, at / 900) * 0.5;
		}
		walls.forEach((wall, at) => (samples[Math.floor(wall * context.sampleRate)] += 0.5 / (at + 1.5)));
	}
	return room;
}

function remember(key: string, make: () => Promise<AudioBuffer>): Promise<AudioBuffer> {
	const known = made.get(key) ?? make();
	made.set(key, known);
	return known;
}

const noteSound = (voice: Instrument, note: number) => remember(`note ${voice} ${note}`, () => record(NOTE_SECONDS, (studio) => INSTRUMENTS[voice](studio, pitchOf(note))));
const materialSound = (material: Material, take: number) => remember(`${material} ${take}`, () => record(MATERIAL_SECONDS, MATERIALS[material]));

function prepareSoon() {
	clearTimeout(preparing);
	if (instrument) preparing = window.setTimeout(() => void prepare(), PREPARE_AFTER);
}

/** One at a time and never during a move, so the phone stays free for what you see. */
async function prepare() {
	const [voice, { season }] = [instrument, mood];
	const isOld = () => voice !== instrument || season !== mood.season;
	// Building the room stops the screen for a moment. So it is done now, while nothing moves, and the first tap only has to wake it.
	await whenStill();
	if (voice) stage ??= buildStage();
	for (const step of FIRST_NOTES) {
		await whenStill();
		if (!voice || isOld()) return;
		await noteSound(voice, noteOf(step, season));
	}
	for (let take = 0; take < TAKES; take++) {
		for (const material of Object.keys(MATERIALS) as Material[]) {
			await whenStill();
			if (isOld()) return;
			await materialSound(material, take);
		}
	}
}
