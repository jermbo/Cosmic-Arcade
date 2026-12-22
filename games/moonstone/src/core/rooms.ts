/** The way through the temple. Each floor is one room. Its moon goes through five phases, and a full moon opens the next floor. */
export const PHASE_COUNT = 5;
/** After the last room the first one comes back, on a higher floor. */
export const ROOM_COUNT = 5;

export interface Spot {
	/** From 1. */
	floor: number;
	/** From 0. */
	room: number;
}

/** Where a player is after filling this many moons. */
export const spotAfter = (moonsFilled: number): Spot => ({ floor: moonsFilled + 1, room: moonsFilled % ROOM_COUNT });

/** The phase of a moon that is this full, from 0 to the last one. A tiny bit extra, so that 2 of 5 is not lost in rounding. */
export const phaseAt = (light: number) => Math.min(PHASE_COUNT - 1, Math.floor(light * PHASE_COUNT + 0.001));
