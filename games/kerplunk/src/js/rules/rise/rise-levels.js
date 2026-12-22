// The levels of Rise: when the next one comes, how fast it is and what it pays. The owner tunes the numbers here.

export const LAST_LEVEL = 15;

/** The rows a player must clear to get past each level. Each line counts up to and with its last level. */
const ROWS_PER_LEVEL = [
	{ upTo: 4, rows: 5 },
	{ upTo: 9, rows: 8 },
	{ upTo: LAST_LEVEL - 1, rows: 10 },
];
const FIRST_STEP_SECONDS = 0.8; // the time a piece takes to float up one row at level 1
const LEVEL_SPEEDUP = 0.84; // each level takes this much of the time of the one before
const POINTS_PER_LEVEL = 0.1; // each level pays this much more for rows: level 1 pays x1, level 11 pays x2

/** The speeds a player can start with. */
export const START_SPEEDS = {
	calm: { name: 'Calm', level: 1 },
	quick: { name: 'Quick', level: 5 },
	wild: { name: 'Wild', level: 10 },
};

const rowsToPass = (level) => ROWS_PER_LEVEL.find(({ upTo }) => level <= upTo).rows;

/**
 * The level after some cleared rows, for a game that started at startLevel.
 * rowsLeft is how many rows the next level needs, or 0 at the last level.
 */
export function levelAfter(rowsCleared, startLevel = 1) {
	let level = startLevel;
	let rows = rowsCleared;
	while (level < LAST_LEVEL && rows >= rowsToPass(level)) {
		rows -= rowsToPass(level);
		level++;
	}
	return { level, rowsLeft: level < LAST_LEVEL ? rowsToPass(level) - rows : 0 };
}

/** The seconds a piece takes to float up one row. */
export const stepSecondsAt = (level) => FIRST_STEP_SECONDS * LEVEL_SPEEDUP ** (level - 1);

/** The points for rows are multiplied by this. */
export const pointsMultiplierAt = (level) => 1 + (level - 1) * POINTS_PER_LEVEL;
