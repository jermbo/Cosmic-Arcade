/** Every number of the run that a play test may change. */

export const LANE_WIDTH = 2.5;
/** Half the width of the path. */
export const PATH_HALF = 4.2;
/** Temple: from the floor path up to the ceiling path. */
export const HALL_HEIGHT = 14;

export const SPEED = {
	start: 25,
	top: 48,
	/** Extra speed for each meter run. */
	perMeter: 0.0065,
	/** How fast the runner gets back to full speed after a stumble. */
	recover: 1.6,
};

export const MOVES = {
	gravity: 46,
	jump: 15.2,
	ramp: 21,
	/** A small hop at the end of a rail. */
	railHop: 7,
	dive: -28,
	slideSeconds: 0.62,
	laneRate: 15,
	/** A jump or slide pressed just before landing still counts. */
	memorySeconds: 0.14,
	flipSeconds: 0.85,
	turnSeconds: 0.36,
};

/** The chaser: 0 is far away, 1 has you. */
export const CHASE = {
	hit: 0.6,
	closeCall: 0.12,
	fadePerSecond: 0.045,
	safeAfterHit: 1.1,
	/** After a hit, points stay at x1 for this long. */
	shakenSeconds: 5,
	/** From these points on, the score counts double and triple. */
	double: 0.24,
	triple: 0.52,
};

export const POINTS = { perMeter: 1, shard: 5, closeCall: 25, smash: 15 };

/** How late a dodge must be to count as a close call, in seconds before the hit. */
export const CLOSE_CALL = { lane: 0.3, jump: 0.17, slide: 0.15, edge: 0.1 };

export const CORNER = {
	/** The turn can be pressed this long before the corner. */
	earlySeconds: 0.75,
	/** And this many meters after it. */
	lateMeters: 2.4,
};

export const RAIL = { height: 1.15, rampMeters: 3, climbPerSecond: 16 };
export const RAMP = { height: 1.7, meters: 6 };

export const POWER = {
	/** Meters between two power-ups. */
	every: 210,
	magnetReach: 15,
	surgeSpeed: 1.55,
	surgeHover: 0.7,
};

export const TRACK = {
	viewAhead: 235,
	keepBehind: 32,
	firstRowAt: 62,
	/** Meters of scenery in one slot. */
	slotMeters: { ring: 130, temple: 48 },
	zoneMeters: 650,
	/** The colors of two zones mix over this many meters. */
	zoneBlend: 90,
};
