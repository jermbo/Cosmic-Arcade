// The power-up meter of Rise: cleared rows fill it, and a full meter earns a power-up.
// Each power-up needs a little more than the one before. The owner tunes the numbers here.

/** What the rows cleared with one piece add. More rows than listed add the most. */
export const METER_POINTS = { 1: 1, 2: 3, 3: 5, 4: 8 };
const MOST_LISTED_ROWS = 4;
export const FIRST_METER_NEED = 10;
const NEED_GROWTH = 2; // each power-up needs this much more than the last one
const MOST_NEED = 20;

export class PowerMeter {
	constructor() {
		this.points = 0;
		this.need = FIRST_METER_NEED;
	}

	/** The rows cleared with one piece. */
	add(rowCount) {
		this.points += METER_POINTS[Math.min(rowCount, MOST_LISTED_ROWS)] ?? 0;
	}

	get isFull() {
		return this.points >= this.need;
	}

	/** Pays for a power-up. The points left over stay. */
	spend() {
		this.points -= this.need;
		this.need = Math.min(MOST_NEED, this.need + NEED_GROWTH);
	}

	/** With no room in the bag, the meter waits: full, but no more than that. */
	waitFull() {
		this.points = this.need;
	}
}
