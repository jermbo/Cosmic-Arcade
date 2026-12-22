/** The plan of a flight to the next room: what happens when. All times are in seconds. */
import { smooth } from './math.ts';
import type { PortalView } from './portal-gl.ts';

/** The stones give their light to the moon first. Then the door opens in it. */
const DOOR = { from: 0.75, to: 1.4 };
const WAY_OUT = { from: 2.65, to: 3.35 };
const COLORS = { from: 1.5, to: 2.5 };

export const FLIGHT = {
	/** The tunnel hides everything from here on, so the room behind it can change. */
	inside: DOOR.to,
	/** The new room is in sight: its stones drop in, and its name shows. */
	arrives: WAY_OUT.from + 0.2,
	ends: WAY_OUT.to + 0.05,
};
/** With calm motion there is no flight: the screen goes dark, and the new room is there. */
export const CALM_FLIGHT: typeof FLIGHT = { inside: 0.3, arrives: 0.32, ends: 0.65 };

/** Rings of stone from the start of the flight to its end. */
const RINGS = 26;

/** `from` is the moon, where the door opens. `width` and `height` are of the screen, in pixels. */
export function viewAt(time: number, from: { x: number; y: number }, width: number, height: number): PortalView {
	const toMiddle = smooth(DOOR.from + 0.2, DOOR.to + 0.6, time);
	const x = from.x + (width / 2 - from.x) * toMiddle;
	const y = from.y + (height / 2 - from.y) * toMiddle;
	// Far enough past the farthest corner to take the glow of the edge along.
	const corner = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
	const whole = (corner / Math.min(width, height)) * 1.35;
	const opening = Math.max(0, Math.min(1, (time - DOOR.from) / (DOOR.to - DOOR.from)));
	const leaving = Math.max(0, Math.min(1, (time - WAY_OUT.from) / (WAY_OUT.to - WAY_OUT.from)));
	return {
		x,
		y,
		open: opening ** 2.4 * whole,
		exit: leaving ** 2.2 * whole,
		depth: smooth(DOOR.from - 0.3, WAY_OUT.to + 0.3, time) * RINGS,
		turn: smooth(DOOR.from, WAY_OUT.to, time) * 1.5,
		mix: smooth(COLORS.from, COLORS.to, time),
	};
}
