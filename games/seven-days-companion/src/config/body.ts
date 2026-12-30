// The body of the player in walk mode. One block is one meter. These are estimates, so change them here after a look at the game.
export const BODY = {
	/** From the middle to the side. */
	radius: 0.28,
	height: 1.75,
	/** With the knees bent, it fits through one block. */
	lowHeight: 0.95,
	/** From the top of the head down to the eyes. */
	brow: 0.15,
	/** This high goes without a jump: stairs, slabs and beds. */
	stepUp: 0.55,
	/** This high goes with a jump. */
	jumpUp: 1.05,
};

/** In blocks for each second. */
export const SPEED = { walk: 4, run: 6.4, low: 1.9, climb: 3, jump: 6.6, longestFall: 40 };
export const GRAVITY = 18.5;
/** How fast the body comes to its speed. In the air it is slower, but the player can still steer. */
export const GRIP = { ground: 16, air: 5 };
/** So many seconds after an edge, a jump still works. Everybody presses a little late. */
export const LATE_JUMP = 0.1;
/** How far the hand reaches, for a door or a hatch. */
export const ARM = 2.8;
