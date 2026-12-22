import { audio, type Engine } from './engine.ts';
import { piano, tick } from './instruments.ts';

// Each effect sound. All notes come from one scale, D major pentatonic, so any two agree.

const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
/** A small tune that the taps walk through. */
const TAP_TUNE = [5, 7, 6, 8, 7, 9, 8, 6, 5, 6, 7, 5, 4, 6, 5, 3];
/** The same sound again within this time is dropped, so a crowd of events stays soft. */
const REPEAT_MS = 70;

const lastPlayed = new Map<string, number>();
let tapStep = 0;

function play(name: string, sound: (engine: Engine) => void): void {
	const engine = audio();
	const now = performance.now();
	if (!engine || now - (lastPlayed.get(name) ?? 0) < REPEAT_MS) return;
	lastPlayed.set(name, now);
	sound(engine);
}

function line(engine: Engine, steps: number[], gap: number, loud: number, seconds: number): void {
	steps.forEach((step, index) => piano(engine, engine.effects, { pitch: SCALE[step], delay: index * gap, loud, seconds }));
}

export const sounds = {
	tap: () =>
		play('tap', (engine) => {
			tick(engine, 1700 + Math.random() * 700, 0.18, 0.035);
			piano(engine, engine.effects, { pitch: SCALE[TAP_TUNE[tapStep++ % TAP_TUNE.length]], loud: 0.07, seconds: 0.28, echo: 0.12, bright: 0.6 });
		}),
	/** `combo` raises the note for each quick squash. */
	squash: (combo: number) =>
		play('squash', (engine) => {
			tick(engine, 420, 0.5, 0.12);
			const step = Math.min(8, 2 + combo);
			line(engine, [step + 2, step], 0.07, 0.15, 0.4);
		}),
	hit: () => play('hit', (engine) => tick(engine, 800, 0.4, 0.07)),
	bug: () => play('bug', (engine) => line(engine, [1, 0], 0.09, 0.05, 0.3)),
	flee: () => play('flee', (engine) => line(engine, [6, 4, 2], 0.06, 0.06, 0.25)),
	hire: () => play('hire', (engine) => line(engine, [3, 5, 7], 0.075, 0.13, 0.6)),
	buy: () => play('buy', (engine) => line(engine, [5, 8], 0.06, 0.12, 0.5)),
	ship: () => play('ship', (engine) => line(engine, [4, 7], 0.05, 0.09, 0.35)),
	milestone: () => play('milestone', (engine) => line(engine, [5, 6, 7, 9], 0.08, 0.13, 0.8)),
	launch: () =>
		play('launch', (engine) => {
			line(engine, [0, 2, 3, 5, 7, 10], 0.085, 0.14, 1.2);
			tick(engine, 3000, 0.12, 0.5, 0.4);
		}),
	money: () => play('money', (engine) => line(engine, [7, 9], 0.08, 0.07, 0.35)),
	mail: () => play('mail', (engine) => line(engine, [8, 6], 0.14, 0.08, 0.7)),
	open: () => play('open', (engine) => tick(engine, 2400, 0.1, 0.03)),
	/** Two notes that rub, and then agree. */
	conflict: () =>
		play('conflict', (engine) => {
			piano(engine, engine.effects, { pitch: 69, loud: 0.13, seconds: 0.5 });
			piano(engine, engine.effects, { pitch: 70, loud: 0.1, seconds: 0.5, delay: 0.02 });
			piano(engine, engine.effects, { pitch: 69, loud: 0.13, seconds: 0.5, delay: 0.28 });
			piano(engine, engine.effects, { pitch: 70, loud: 0.1, seconds: 0.5, delay: 0.3 });
		}),
	settle: () => play('settle', (engine) => line(engine, [2, 4, 7], 0.05, 0.13, 0.9)),
	/** A round: three warm chords that climb. */
	round: () =>
		play('round', (engine) => {
			const chords = [[50, 62, 66, 69], [55, 62, 67, 71], [57, 69, 73, 76, 81]];
			chords.forEach((chord, i) => {
				for (const pitch of chord) piano(engine, engine.effects, { pitch, delay: i * 0.34, loud: 0.09, seconds: i === 2 ? 2.2 : 0.7, echo: 0.4 });
			});
		}),
	boot: () => play('boot', (engine) => line(engine, [0, 3, 5, 8], 0.16, 0.1, 1.4)),
	/** The bell of the IPO. */
	bell: () =>
		play('bell', (engine) => {
			for (const [i, delay] of [0, 0.45, 0.9].entries()) {
				for (const pitch of [86, 93]) piano(engine, engine.effects, { pitch, delay, loud: 0.1, seconds: 1.6 + i * 0.4, echo: 0.6, bright: 2 });
			}
		}),
};
