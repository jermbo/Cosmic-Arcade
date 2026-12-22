import { audio, peekAudio, whenAudioUnlocked } from './engine.ts';
import { piano } from './instruments.ts';
import { every } from '@arcade/app-life';

// A quiet loop that writes itself: slow chords, a soft bass and a few notes of tune.

const BEAT_SECONDS = 60 / 68;
const BEATS_PER_BAR = 4;
const BAR_SECONDS = BEAT_SECONDS * BEATS_PER_BAR;
/** Each check wakes the phone, so it runs four times a second, not more. */
const CHECK_MS = 250;
/** A bar is planned this far ahead, so a late check never makes the music stumble. */
const LOOK_AHEAD_SECONDS = 0.6;

/** D, B minor, G, A: each as a bass note and three notes above it. */
const BARS = [
	{ bass: 38, chord: [57, 62, 66] },
	{ bass: 35, chord: [59, 62, 66] },
	{ bass: 43, chord: [59, 62, 67] },
	{ bass: 45, chord: [57, 61, 64] },
	{ bass: 38, chord: [57, 62, 66] },
	{ bass: 42, chord: [57, 61, 66] },
	{ bass: 43, chord: [59, 62, 67] },
	{ bass: 45, chord: [57, 61, 64] },
];
const TUNE = [74, 76, 78, 81, 83, 81, 78, 76];

/** Stops the check timer. Undefined while no timer runs. */
let stopTimer: (() => void) | undefined;
let bar = 0;
let nextBarAt = 0;
let on = false;

/** Music on. The timer waits for the first tap, because no sound can play before it. */
export function startMusic(): void {
	on = true;
	whenAudioUnlocked(startTimer);
}

/** Music off: the timer stops too, so it never wakes the phone to do nothing. */
export function stopMusic(): void {
	on = false;
	stopTimer?.();
	stopTimer = undefined;
}

// `every` stops in the background and starts again on return.
function startTimer(): void {
	if (!on || stopTimer) return;
	nextBarAt = 0;
	stopTimer = every(CHECK_MS, schedule);
}

function schedule(): void {
	const peek = peekAudio();
	if (!peek) return;
	const now = peek.context.currentTime;
	if (nextBarAt < now) nextBarAt = now + 0.1;
	if (nextBarAt - now > LOOK_AHEAD_SECONDS) return;
	// Only a bar that is due wakes the sound engine and keeps it from resting.
	const engine = audio(BAR_SECONDS);
	if (!engine) return;

	const { bass, chord } = BARS[bar % BARS.length];
	const at = nextBarAt - now;
	const soft = { echo: 0.2, bright: 0.45 };
	piano(engine, engine.music, { ...soft, pitch: bass, delay: at, loud: 0.12, seconds: BEAT_SECONDS * 3.4 });
	chord.forEach((pitch, i) => {
		piano(engine, engine.music, { ...soft, pitch, delay: at + BEAT_SECONDS * 0.5 + i * 0.045, loud: 0.06, seconds: BEAT_SECONDS * 3 });
	});
	for (let beat = 1; beat < BEATS_PER_BAR; beat++) {
		if (Math.random() > 0.34) continue;
		const pitch = TUNE[(bar * 3 + beat * 2) % TUNE.length];
		piano(engine, engine.music, { ...soft, pitch, delay: at + BEAT_SECONDS * beat, loud: 0.055, seconds: BEAT_SECONDS * 1.6, echo: 0.45 });
	}
	bar += 1;
	nextBarAt += BAR_SECONDS;
}
