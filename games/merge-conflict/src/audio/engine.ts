// The sound system: one context, a bus for effects, a bus for music and a shared room echo.

import { restWhenQuiet, resumeContext, suspendContext } from '@arcade/app-life';

export interface Mix {
	volume: number;
	effects: number;
	music: number;
	muted: boolean;
}

export interface Engine {
	context: AudioContext;
	effects: GainNode;
	music: GainNode;
	/** Send a part of a sound here for the echo. */
	room: GainNode;
}

const ROOM_SECONDS = 1.8;
const MUSIC_TRIM = 0.55;

let engine: Engine | null = null;
let master: GainNode | null = null;
let mix: Mix = { volume: 0.7, effects: 0.8, music: 0.5, muted: false };
/** Lets the context rest after a quiet spell, so a silent game does not keep the sound hardware awake. */
let quiet: ReturnType<typeof restWhenQuiet> | null = null;
/** True once a tap has let the context run. After that, a sound may wake it on its own. */
let unlocked = false;
const unlockWaiters = new Set<() => void>();

/** Builds the system, or wakes it. A browser allows sound only after a tap or a key. */
export function wakeAudio(): Engine | null {
	if (!engine) engine = build();
	if (!engine) return null;
	// Muted, a tap only needs to unlock the sound once. It need not wake the hardware each time.
	if (!unlocked || !mix.muted) {
		quiet?.heard();
		resumeContext(engine.context);
	}
	return engine;
}

/**
 * The system, ready for a sound that lasts about `seconds`. It wakes a resting context: the
 * sound is planned at once and plays the moment the context runs. Null before the first tap.
 */
export function audio(seconds = 0): Engine | null {
	const ready = peekAudio();
	if (!ready) return null;
	quiet?.heard(seconds);
	// After a lock or a call, a phone can leave the context suspended. A sound starts it again.
	resumeContext(ready.context);
	return ready;
}

/** The system, without waking it: for a check that may not lead to a sound. */
export function peekAudio(): Engine | null {
	return engine && unlocked && !mix.muted ? engine : null;
}

/** Runs `fn` once the first tap has let sound play, or now if it already has. */
export function whenAudioUnlocked(fn: () => void): void {
	if (unlocked) fn();
	else unlockWaiters.add(fn);
}

export function setMix(next: Mix): void {
	mix = { ...next };
	apply();
}

export function pauseAudio(): void {
	suspendContext(engine?.context);
}

function build(): Engine | null {
	if (!('AudioContext' in window)) return null;
	const context = new AudioContext();
	const compressor = context.createDynamicsCompressor();
	compressor.threshold.value = -18;
	compressor.ratio.value = 4;
	compressor.connect(context.destination);
	master = context.createGain();
	master.connect(compressor);

	const effects = context.createGain();
	const music = context.createGain();
	effects.connect(master);
	music.connect(master);

	const room = context.createGain();
	const echo = context.createConvolver();
	echo.buffer = roomImpulse(context);
	const wet = context.createGain();
	wet.gain.value = 0.5;
	room.connect(echo);
	echo.connect(wet);
	wet.connect(effects);

	const built = { context, effects, music, room };
	quiet = restWhenQuiet(context);
	context.addEventListener('statechange', () => {
		if (context.state === 'running' && !unlocked) unlock();
	});
	queueMicrotask(apply);
	return built;
}

function unlock(): void {
	unlocked = true;
	for (const fn of unlockWaiters) fn();
	unlockWaiters.clear();
}

function apply(): void {
	if (!engine || !master) return;
	const at = engine.context.currentTime;
	master.gain.setTargetAtTime(mix.muted ? 0 : mix.volume, at, 0.02);
	engine.effects.gain.setTargetAtTime(mix.effects, at, 0.02);
	engine.music.gain.setTargetAtTime(mix.music * MUSIC_TRIM, at, 0.05);
}

/** Soft noise that fades: the sound of a small room. */
function roomImpulse(context: AudioContext): AudioBuffer {
	const length = Math.floor(context.sampleRate * ROOM_SECONDS);
	const buffer = context.createBuffer(2, length, context.sampleRate);
	for (let channel = 0; channel < 2; channel++) {
		const samples = buffer.getChannelData(channel);
		let smooth = 0;
		for (let i = 0; i < length; i++) {
			smooth = smooth * 0.7 + (Math.random() * 2 - 1) * 0.3;
			samples[i] = smooth * (1 - i / length) ** 3;
		}
	}
	return buffer;
}
