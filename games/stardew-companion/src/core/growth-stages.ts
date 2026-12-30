// How Speed-Gro shortens the growing time of a plant. It has no game data, so the data script can use it too.

/** The game goes over the stages at most this many times. */
const MOST_ROUNDS = 3;

/**
 * The days that a plant needs when it grows this much faster. `stages` has the days of each stage.
 * The game rounds the days that it takes off up. Then it takes one day from each stage in turn, and the first stage keeps one day.
 * It also "takes" days from a stage that has none left, so a plant with short stages can lose fewer days than you expect.
 */
export function daysToGrow(stages: readonly number[], percent: number): number {
	const left = [...stages];
	// The game counts the percent with a small number (32 bits). There 10% is a little more than 10%, and that decides how 10 days round.
	let toTake = Math.ceil(sum(stages) * Math.fround(percent / 100));
	for (let round = 0; round < MOST_ROUNDS; round++) {
		for (let stage = 0; stage < left.length && toTake > 0; stage++) {
			if (stage === 0 && left[stage] <= 1) continue;
			left[stage]--;
			toTake--;
		}
	}
	return sum(left.map((days) => Math.max(0, days)));
}

const sum = (days: readonly number[]) => days.reduce((total, day) => total + day, 0);
