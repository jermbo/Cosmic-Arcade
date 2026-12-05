import { audio } from './engine.ts';
import { piano } from './instruments.ts';
import { isAsleep, onLife } from '@arcade/app-life';

// A quiet loop that writes itself: slow chords, a soft bass and a few notes of tune.

const BEAT_SECONDS = 60 / 68;
const BEATS_PER_BAR = 4;
const LOOK_AHEAD_SECONDS = 0.4;
const CHECK_MS = 120;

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

let timer: number | undefined;
let bar = 0;
let nextBarAt = 0;
/** Music was on when the app went to the background. */
let wanted = false;

// The timer stops in the background and starts again on return.
onLife((asleep) => {
	if (asleep) {
		if (timer !== undefined) wanted = true;
		clearInterval(timer);
		timer = undefined;
	} else if (wanted) {
		wanted = false;
		startMusic();
	}
});

export function startMusic(): void {
	if (isAsleep()) {
		wanted = true;
		return;
	}
	if (timer !== undefined) return;
	nextBarAt = 0;
	timer = setInterval(schedule, CHECK_MS);
}

export function stopMusic(): void {
	wanted = false;
	clearInterval(timer);
	timer = undefined;
}

function schedule(): void {
	const engine = audio();
	if (!engine) return;
	const now = engine.context.currentTime;
	if (nextBarAt < now) nextBarAt = now + 0.1;
	if (nextBarAt - now > LOOK_AHEAD_SECONDS) return;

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
	nextBarAt += BEAT_SECONDS * BEATS_PER_BAR;
}
