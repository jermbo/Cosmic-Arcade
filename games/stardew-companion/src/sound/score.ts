// What each sound plays. All notes come from one scale, so any two sounds fit together.

/** A note: step on the scale, start in seconds, level, length in seconds. */
export type Note = [step: number, start: number, level: number, length: number];

const run = (steps: number[], gap: number, level: number, length: number): Note[] => steps.map((step, at) => [step, at * gap, level, length]);

export const SCORE = {
	tap: [[7, 0, 0.09, 0.22]],
	// The four tabs, and the four seasons, climb the scale.
	first: [[5, 0, 0.12, 0.5]],
	second: [[7, 0, 0.12, 0.5]],
	third: [[8, 0, 0.12, 0.5]],
	fourth: [[10, 0, 0.12, 0.5]],
	open: [[5, 0, 0.1, 0.35], [8, 0.06, 0.11, 0.6]],
	back: [[8, 0, 0.09, 0.3], [5, 0.06, 0.1, 0.5]],
	check: [[7, 0, 0.12, 0.3], [10, 0.055, 0.14, 0.7]],
	uncheck: [[7, 0, 0.1, 0.3], [4, 0.06, 0.1, 0.45]],
	/** A bundle is done. */
	bundle: [...run([5, 7, 8, 10, 12], 0.085, 0.13, 1), [15, 0.46, 0.12, 1.8], [5, 0.46, 0.1, 1.8], [8, 0.46, 0.08, 1.8]],
	/** Everything on the farm is done. */
	farm: [...run([0, 3, 5, 7, 8, 10, 12, 13, 15], 0.1, 0.13, 1.2), ...run([5, 8, 10, 15], 0.03, 0.12, 2.6).map(([step, start, level, length]): Note => [step, start + 1, level, length])],
	/** The sun comes up, and the sun goes down. */
	day: run([5, 8, 10, 13], 0.09, 0.11, 0.9),
	night: run([10, 7, 5, 2], 0.12, 0.11, 1.3),
	/** The letters of a search. Each one is a step higher. */
	letter0: [[5, 0, 0.05, 0.18]],
	letter1: [[6, 0, 0.05, 0.18]],
	letter2: [[7, 0, 0.05, 0.18]],
	letter3: [[8, 0, 0.05, 0.18]],
	letter4: [[9, 0, 0.05, 0.18]],
	letter5: [[10, 0, 0.05, 0.18]],
} satisfies Record<string, Note[]>;

export type SoundName = keyof typeof SCORE;

const SCALE = [0, 2, 4, 7, 9];
const LOWEST = 50; // The D below middle C.

/** The pitch of a step in Hz. Five steps are one octave. */
export function pitchOf(step: number): number {
	const note = LOWEST + SCALE[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5);
	return 440 * 2 ** ((note - 69) / 12);
}
