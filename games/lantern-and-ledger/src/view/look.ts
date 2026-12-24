/** Turning in quarter steps, and looking round a little by dragging. */

import type { Heading } from '../core/compass.ts';

const QUARTER = Math.PI / 2;
const FARTHEST_ASIDE = 0.75;
const FARTHEST_UP = 0.5;
/** A touch that moves less than this is a tap, not a drag. */
const TAP_PIXELS = 9;

export interface Look {
	heading: number;
	aside: number;
	up: number;
	/** 1 turns left, -1 turns right. */
	turn(direction: 1 | -1): void;
	/** Looks one way at once, with no turn. */
	face(heading: Heading): void;
	/** Moves toward the wanted view. Returns true while something still moves. */
	settle(seconds: number): boolean;
}

export function createLook(canvas: HTMLElement, onTap: () => void): Look {
	let quarters = 0;
	let wantedAside = 0;
	let wantedUp = 0;
	let dragFrom: { x: number; y: number } | null = null;
	let isTap = false;

	canvas.addEventListener('pointerdown', (event) => {
		canvas.setPointerCapture(event.pointerId);
		dragFrom = { x: event.clientX, y: event.clientY };
		isTap = true;
	});
	canvas.addEventListener('pointermove', (event) => {
		if (!dragFrom) return;
		if (isTap && Math.hypot(event.clientX - dragFrom.x, event.clientY - dragFrom.y) < TAP_PIXELS) return;
		isTap = false;
		const radiansPerPixel = 1.7 / Math.max(320, canvas.clientWidth);
		wantedAside = clamp((event.clientX - dragFrom.x) * radiansPerPixel, FARTHEST_ASIDE);
		wantedUp = clamp((event.clientY - dragFrom.y) * radiansPerPixel, FARTHEST_UP);
	});
	const letGo = () => {
		dragFrom = null;
		wantedAside = 0;
		wantedUp = 0;
	};
	canvas.addEventListener('pointerup', () => {
		if (dragFrom && isTap) onTap();
		letGo();
	});
	canvas.addEventListener('pointercancel', letGo);

	const look: Look = {
		heading: 0,
		aside: 0,
		up: 0,
		turn(direction) {
			quarters += direction;
		},
		face(heading) {
			quarters = heading;
			look.heading = heading * QUARTER;
		},
		settle(seconds) {
			const turning = 1 - Math.exp(-7 * seconds);
			const looking = 1 - Math.exp(-(dragFrom ? 16 : 4.5) * seconds);
			look.heading = approach(look.heading, quarters * QUARTER, turning);
			look.aside = approach(look.aside, wantedAside, looking);
			look.up = approach(look.up, wantedUp, looking);
			return dragFrom !== null || look.heading !== quarters * QUARTER || look.aside !== wantedAside || look.up !== wantedUp;
		},
	};
	return look;
}

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));

/** Moves a part of the way, and lands exactly once it is close. */
function approach(from: number, to: number, part: number): number {
	const next = from + (to - from) * part;
	return Math.abs(to - next) < 0.0008 ? to : next;
}
