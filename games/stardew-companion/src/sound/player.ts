// Plays the sounds. Each one is made once, ahead of time, so a tap only has to start it.
import { onLife, restWhenQuiet, resumeContext, suspendContext } from '@arcade/app-life';
import { INSTRUMENTS, lowpass } from './instruments.ts';
import type { Instrument } from './instruments.ts';
import { pitchOf, SCORE } from './score.ts';
import type { SoundName } from './score.ts';

const RATE = 44_100;
const ROOM_SECONDS = 0.9;
const ROOM_LEVEL = 0.22;
/** The first screen comes first (milliseconds). */
const PREPARE_AFTER = 800;

let context: AudioContext | null = null;
let quiet: ReturnType<typeof restWhenQuiet> | null = null;
let instrument: Instrument | null = null;
let preparing = 0;
const made = new Map<string, Promise<AudioBuffer>>();

onLife((isAsleep) => {
	if (isAsleep) suspendContext(context);
});

/** `null` is no sound. */
export function setInstrument(next: Instrument | null) {
	instrument = next;
	if (!next) return;
	clearTimeout(preparing);
	preparing = window.setTimeout(() => void prepare(next), PREPARE_AFTER);
}

/** One at a time, so the phone stays free for the player. */
async function prepare(voice: Instrument) {
	for (const name of Object.keys(SCORE) as SoundName[]) {
		if (instrument !== voice) return;
		await soundOf(voice, name);
	}
}

/** Call it from a tap: a browser gives no sound before one. */
export function play(name: SoundName) {
	if (!instrument) return;
	const player = (context ??= start());
	// It stopped when you went back to the game, so wake it here.
	resumeContext(player);
	quiet?.heard();
	void soundOf(instrument, name).then((buffer) => {
		const source = player.createBufferSource();
		source.buffer = buffer;
		source.connect(player.destination);
		source.start();
		quiet?.heard(buffer.duration);
	});
}

function start(): AudioContext {
	// Music or a podcast on the phone keeps playing next to these sounds.
	const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
	if (session) session.type = 'ambient';
	const player = new AudioContext({ latencyHint: 'interactive' });
	quiet = restWhenQuiet(player);
	return player;
}

function soundOf(voice: Instrument, name: SoundName): Promise<AudioBuffer> {
	const key = `${voice} ${name}`;
	const known = made.get(key) ?? render(voice, name);
	made.set(key, known);
	return known;
}

function render(voice: Instrument, name: SoundName): Promise<AudioBuffer> {
	const notes = SCORE[name];
	const end = Math.max(...notes.map(([, start, , length]) => start + length));
	const studio = new OfflineAudioContext(2, Math.ceil(RATE * (end + ROOM_SECONDS)), RATE);
	const mix = lowpass(studio, 5000);
	const room = studio.createConvolver();
	const roomLevel = studio.createGain();
	room.buffer = smallRoom(studio);
	roomLevel.gain.value = ROOM_LEVEL;
	mix.connect(studio.destination);
	mix.connect(room).connect(roomLevel).connect(studio.destination);
	for (const [step, at, level, length] of notes) INSTRUMENTS[voice](studio, mix, at, pitchOf(step), level, length);
	return studio.startRendering();
}

function smallRoom(studio: BaseAudioContext): AudioBuffer {
	const length = Math.floor(studio.sampleRate * ROOM_SECONDS);
	const room = studio.createBuffer(2, length, studio.sampleRate);
	for (const channel of [0, 1]) {
		const samples = room.getChannelData(channel);
		for (let at = 0; at < length; at++) samples[at] = (Math.random() * 2 - 1) * (1 - at / length) ** 3;
	}
	return room;
}
