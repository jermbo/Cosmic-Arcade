/** The way through the temple: each full moon opens the next room. After the last room a new level starts. */
export const ROOMS_PER_LEVEL = 5;

export interface Spot {
	/** From 1. */
	level: number;
	/** From 0. */
	room: number;
}

/** Where a player is after filling this many moons. */
export const spotAfter = (moonsFilled: number): Spot => ({ level: Math.floor(moonsFilled / ROOMS_PER_LEVEL) + 1, room: moonsFilled % ROOMS_PER_LEVEL });
