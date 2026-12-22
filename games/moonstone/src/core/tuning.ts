/** Every number that changes how the game feels to play. Tune here. */

export const SIZE = 8;

export const POINTS = {
	/** For each piece cleared, times the chain (the 2nd wave of a swap pays double). */
	piece: 10,
	/** Extra for making a special. */
	comet: 40,
	supernova: 60,
	moonstone: 120,
};

export const MOON = {
	/** Pieces to clear on the first floor: five phases of the moon. A full moon drops a free moonstone and opens the next floor. */
	firstGoal: 75,
	/** Each floor asks for this many more. */
	goalStep: 10,
};

export const CLOCK = {
	startSeconds: 60,
	/** The clock never holds more than this. */
	mostSeconds: 90,
	/** Seconds added for each special made. */
	comet: 2,
	supernova: 3,
	moonstone: 5,
};

export const COINS = {
	/** Points for one coin. */
	pointsEach: 400,
	/** Extra for a new best score. */
	newBest: 10,
};

/** Milliseconds between one cell and the next as a blast travels. */
export const BLAST_MS_PER_CELL = 50;
